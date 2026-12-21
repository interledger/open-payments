import { execFileSync } from 'node:child_process'
import { dirname } from 'node:path'
import * as yaml from 'js-yaml'
import type { OpenAPIV3_1 } from 'openapi-types'
import { SPEC_DIR } from './spec-dir.js'
import {
  SPEC_SERVERS,
  scalarUrl,
  type ApiOperation,
  type SpecFile
} from './api-operations.js'

// Renders one operation of the specs as a Starlight Markdown page. The pages
// are the readable-without-JavaScript counterpart to the Scalar explorer at
// /apis/: everything here is plain Markdown, so Starlight prerenders it, and
// search, the links validator, the sitemap and llms.txt all pick it up.

type Doc = OpenAPIV3_1.Document
type Schema = OpenAPIV3_1.SchemaObject
type Ref = OpenAPIV3_1.ReferenceObject

// Nesting beyond this is cut off. The deepest real chain in the specs (grant
// request → access token → access item → limits → interval amounts) fits.
const MAX_DEPTH = 8

function isRef(value: unknown): value is Ref {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Ref).$ref === 'string'
  )
}

function refName(ref: string): string {
  return ref.split('/').pop() ?? ref
}

/**
 * Follows `$ref`s within the same document. Keys written next to a `$ref`
 * (OpenAPI 3.1 allows `description` and `summary` there) win over the target's.
 */
function resolve<T>(doc: Doc, value: T | Ref): T {
  let current: unknown = value
  let siblings: Record<string, unknown> = {}
  for (let hops = 0; isRef(current); hops++) {
    if (hops > 20) throw new Error(`$ref loop at ${current.$ref}`)
    const { $ref, ...rest } = current as Ref & Record<string, unknown>
    siblings = { ...rest, ...siblings }
    if (!$ref.startsWith('#/')) throw new Error(`External $ref ${$ref}`)
    current = $ref
      .slice(2)
      .split('/')
      .map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'))
      .reduce<unknown>(
        (node, key) => (node as Record<string, unknown> | undefined)?.[key],
        doc
      )
    if (current === undefined) throw new Error(`Dangling $ref ${$ref}`)
  }
  return { ...(current as object), ...siblings } as T
}

/** Folds `allOf` members into one schema: properties and `required` combine. */
function flatten(doc: Doc, input: Schema | Ref): Schema {
  const schema = resolve<Schema>(doc, input)
  if (!schema.allOf) return schema
  const { allOf, ...rest } = schema
  const merged: Schema = { ...rest }
  for (const part of allOf.map((member) => flatten(doc, member))) {
    merged.type ??= part.type
    merged.description ??= part.description
    merged.properties = { ...part.properties, ...merged.properties }
    merged.required = [...(merged.required ?? []), ...(part.required ?? [])]
    if (part.oneOf) merged.oneOf ??= part.oneOf
    if (part.anyOf) merged.anyOf ??= part.anyOf
  }
  return merged
}

function code(value: unknown): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``
}

function typeLabel(doc: Doc, input: Schema | Ref): string {
  const schema = flatten(doc, input)
  const name = isRef(input) ? refName(input.$ref) : undefined
  if (schema.type === 'array') {
    const items = (schema as OpenAPIV3_1.ArraySchemaObject).items
    return items ? `array of ${typeLabel(doc, items)}` : 'array'
  }
  let type = Array.isArray(schema.type)
    ? schema.type.join(' or ')
    : (schema.type ?? (schema.properties ? 'object' : undefined))
  if (!type && (schema.oneOf || schema.anyOf)) type = 'one of several shapes'
  if (!type) type = 'any'
  if (schema.format) type += ` (${schema.format})`
  if (name && type.startsWith('object')) type += ` (${name})`
  return type
}

function constraints(schema: Schema): string[] {
  const notes: string[] = []
  if (schema.enum) {
    notes.push(`Allowed values: ${schema.enum.map(code).join(', ')}.`)
  }
  if (schema.const !== undefined) notes.push(`Value: ${code(schema.const)}.`)
  if (schema.default !== undefined) {
    notes.push(`Default: ${code(schema.default)}.`)
  }
  const ranges: [keyof Schema, string][] = [
    ['minimum', 'Minimum'],
    ['maximum', 'Maximum'],
    ['minLength', 'Minimum length'],
    ['maxLength', 'Maximum length'],
    ['minItems', 'Minimum items'],
    ['maxItems', 'Maximum items']
  ]
  for (const [key, label] of ranges) {
    if (schema[key] !== undefined) notes.push(`${label}: ${schema[key]}.`)
  }
  if (schema.pattern) notes.push(`Pattern: ${code(schema.pattern)}.`)
  return notes
}

/**
 * Constraints on the items of an array whose items are a plain value, such as
 * the allowed values of a string. Object and variant items are rendered as
 * nested list items by `schemaChildren` instead.
 */
function itemConstraints(doc: Doc, schema: Schema): string[] {
  if (schema.type !== 'array') return []
  const notes: string[] = []
  const items = (schema as OpenAPIV3_1.ArraySchemaObject).items
  if (items) {
    const item = flatten(doc, items)
    if (!item.properties && !item.oneOf && !item.anyOf) {
      for (const note of constraints(item)) {
        notes.push(
          note.startsWith('Allowed values: ')
            ? note.replace('Allowed values: ', 'Allowed values for each item: ')
            : `Each item: ${note}`
        )
      }
    }
  }
  if (schema.uniqueItems) notes.push('Items must be unique.')
  return notes
}

/** Indents every line after the first, so Markdown keeps it in the list item. */
function indentBlock(text: string, indent: string): string {
  return text
    .trim()
    .split('\n')
    .map((line, i) => (i === 0 || line === '' ? line : indent + line))
    .join('\n')
}

/**
 * The body of a schema as nested Markdown list items: its properties, the items
 * of an array, or its `oneOf`/`anyOf` variants. `seen` holds the `$ref`s on
 * the current branch, so a self-referencing schema stops instead of looping.
 */
function schemaChildren(
  doc: Doc,
  input: Schema | Ref,
  indent: string,
  depth: number,
  seen: Set<string>
): string[] {
  if (depth > MAX_DEPTH) return []
  if (isRef(input)) {
    if (seen.has(input.$ref)) return []
    seen = new Set(seen).add(input.$ref)
  }
  const schema = flatten(doc, input)
  const lines: string[] = []

  if (schema.type === 'array') {
    const items = (schema as OpenAPIV3_1.ArraySchemaObject).items
    if (items) lines.push(...schemaChildren(doc, items, indent, depth, seen))
    return lines
  }

  const required = new Set(schema.required ?? [])
  for (const [name, prop] of Object.entries(schema.properties ?? {})) {
    lines.push(
      ...propertyItem(doc, name, prop, required.has(name), indent, depth, seen)
    )
  }

  const variants = schema.oneOf ?? schema.anyOf
  if (variants) {
    lines.push(`${indent}- ${schema.oneOf ? 'One of' : 'Any of'}:`)
    for (const variant of variants) {
      const resolved = flatten(doc, variant)
      const label =
        resolved.title ??
        (isRef(variant) ? refName(variant.$ref) : typeLabel(doc, variant))
      const inner = indent + '  '
      const type = typeLabel(doc, variant)
      const showType = !type.startsWith('object') && type !== label
      lines.push(`${inner}- **${label}**${showType ? ` (${type})` : ''}`)
      if (resolved.description) {
        lines.push(
          `${inner}  ${indentBlock(resolved.description, inner + '  ')}`
        )
      }
      lines.push(...schemaChildren(doc, variant, inner + '  ', depth + 1, seen))
    }
  }
  return lines
}

function propertyItem(
  doc: Doc,
  name: string,
  input: Schema | Ref,
  required: boolean,
  indent: string,
  depth: number,
  seen: Set<string>
): string[] {
  const schema = flatten(doc, input)
  const inner = indent + '  '
  const meta = [typeLabel(doc, input), required ? 'required' : 'optional']
  if (schema.readOnly) meta.push('read-only')
  const notes = [
    schema.description?.trim(),
    ...constraints(schema),
    ...itemConstraints(doc, schema)
  ].filter(Boolean) as string[]
  const text = notes.length ? `: ${indentBlock(notes.join(' '), inner)}` : ''
  return [
    `${indent}- ${code(name)} (${meta.join(', ')})${text}`,
    ...schemaChildren(doc, input, inner, depth + 1, seen)
  ]
}

/** A whole schema: a line on its type and description, then its body. */
function renderSchema(doc: Doc, input: Schema | Ref): string {
  const schema = flatten(doc, input)
  const lines = [`Type: ${typeLabel(doc, input)}`]
  if (schema.description) lines.push('', schema.description.trim())
  const notes = [...constraints(schema), ...itemConstraints(doc, schema)]
  if (notes.length) lines.push('', notes.join(' '))
  const children = schemaChildren(doc, input, '', 0, new Set())
  if (children.length) lines.push('', ...children)
  return lines.join('\n')
}

function renderExamples(
  doc: Doc,
  media: OpenAPIV3_1.MediaTypeObject,
  heading: string
): string[] {
  const examples: [string, unknown][] = Object.entries(media.examples ?? {})
    .map(([name, example]): [string, unknown] => {
      const resolved = resolve<OpenAPIV3_1.ExampleObject>(doc, example)
      return [resolved.summary ?? name, resolved.value]
    })
    .filter(([, value]) => value !== undefined)
  if (!examples.length && media.example !== undefined) {
    examples.push(['Example', media.example])
  }
  return examples.flatMap(([name, value]) => [
    `${heading} Example: ${name}`,
    '',
    '```json',
    JSON.stringify(value, null, 2),
    '```',
    ''
  ])
}

function renderContent(
  doc: Doc,
  content: Record<string, OpenAPIV3_1.MediaTypeObject> | undefined,
  heading: string
): string[] {
  const lines: string[] = []
  for (const [type, media] of Object.entries(content ?? {})) {
    lines.push(`Content type: ${code(type)}`, '')
    if (media.schema) lines.push(renderSchema(doc, media.schema), '')
    lines.push(...renderExamples(doc, media, heading))
  }
  return lines
}

function renderParameters(o: ApiOperation): string[] {
  // Operation-level parameters override path-level ones with the same name
  // and location, as OpenAPI specifies.
  const byKey = new Map<string, OpenAPIV3_1.ParameterObject>()
  for (const param of [...o.pathParams, ...(o.op.parameters ?? [])]) {
    const resolved = resolve<OpenAPIV3_1.ParameterObject>(o.doc, param)
    byKey.set(`${resolved.in}:${resolved.name}`, resolved)
  }
  if (!byKey.size) return []
  const order = ['path', 'query', 'header', 'cookie']
  const params = [...byKey.values()].sort(
    (a, b) => order.indexOf(a.in) - order.indexOf(b.in)
  )
  const lines = ['## Parameters', '']
  for (const param of params) {
    const meta = [
      `${param.in}`,
      param.schema ? typeLabel(o.doc, param.schema) : undefined,
      param.required ? 'required' : 'optional'
    ].filter(Boolean)
    const notes = [
      param.description?.trim(),
      ...(param.schema
        ? [
            ...constraints(flatten(o.doc, param.schema)),
            ...itemConstraints(o.doc, flatten(o.doc, param.schema))
          ]
        : [])
    ].filter(Boolean) as string[]
    const text = notes.length ? `: ${indentBlock(notes.join(' '), '  ')}` : ''
    lines.push(`- ${code(param.name)} (${meta.join(', ')})${text}`)
  }
  return [...lines, '']
}

/** Whether the operation takes a `Signature` header, and if it must be sent. */
function signatureRequirement(
  o: ApiOperation
): 'required' | 'optional' | undefined {
  const header = [...o.pathParams, ...(o.op.parameters ?? [])]
    .map((param) => resolve<OpenAPIV3_1.ParameterObject>(o.doc, param))
    .find((param) => param.in === 'header' && param.name === 'Signature')
  if (!header) return undefined
  return header.required ? 'required' : 'optional'
}

function renderAuthorization(o: ApiOperation): string[] {
  const security = o.op.security ?? o.doc.security ?? []
  const needsToken = security.some((req) => Object.keys(req).length > 0)
  const lines = ['## Authorization', '']
  lines.push(
    needsToken
      ? 'Requires a GNAP access token, issued by the authorization server through [grant negotiation](/identity/grants/). Send it in the `Authorization` header with the `GNAP` prefix.'
      : 'No access token is required.'
  )
  const signature = signatureRequirement(o)
  if (signature === 'required') {
    lines.push(
      '',
      'The request must be signed with the client’s key using [HTTP message signatures](/identity/http-signatures/), sent in the `Signature` and `Signature-Input` headers.'
    )
  } else if (signature === 'optional') {
    lines.push(
      '',
      'The request can be signed with the client’s key using [HTTP message signatures](/identity/http-signatures/). The `Signature` and `Signature-Input` headers are optional for this operation.'
    )
  }
  return [...lines, '']
}

function renderRequestBody(o: ApiOperation): string[] {
  if (!o.op.requestBody) return []
  const body = resolve<OpenAPIV3_1.RequestBodyObject>(o.doc, o.op.requestBody)
  const lines = ['## Request body', '']
  lines.push(body.required ? 'Required.' : 'Optional.', '')
  if (body.description?.trim()) lines.push(body.description.trim(), '')
  return [...lines, ...renderContent(o.doc, body.content, '###')]
}

function renderResponses(o: ApiOperation): string[] {
  const lines = ['## Responses', '']
  for (const [status, value] of Object.entries(o.op.responses ?? {})) {
    const response = resolve<OpenAPIV3_1.ResponseObject>(o.doc, value)
    lines.push(`### ${status} ${response.description ?? ''}`.trimEnd(), '')
    const headers = Object.entries(response.headers ?? {})
    if (headers.length) {
      lines.push('Headers:', '')
      for (const [name, header] of headers) {
        const resolved = resolve<OpenAPIV3_1.HeaderObject>(o.doc, header)
        const type = resolved.schema ? typeLabel(o.doc, resolved.schema) : ''
        const text = resolved.description?.trim()
          ? `: ${indentBlock(resolved.description, '  ')}`
          : ''
        lines.push(`- ${code(name)}${type ? ` (${type})` : ''}${text}`)
      }
      lines.push('')
    }
    lines.push(...renderContent(o.doc, response.content, '####'))
  }
  return lines
}

/** First sentence of the description, without Markdown, for meta tags. */
function metaDescription(o: ApiOperation): string {
  const text = (o.op.description ?? '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  const sentence = text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text
  return sentence || `${o.summary} (${o.specTitle} API reference).`
}

const lastCommitDates = new Map<SpecFile, Date | undefined>()

/** When the spec file last changed, from the specifications submodule. */
function specLastUpdated(file: SpecFile): Date | undefined {
  if (!lastCommitDates.has(file)) {
    let date: Date | undefined
    try {
      const out = execFileSync(
        'git',
        ['log', '-1', '--format=%cI', '--', `openapi/${file}`],
        { cwd: dirname(SPEC_DIR), encoding: 'utf-8', stdio: 'pipe' }
      ).trim()
      date = out ? new Date(out) : undefined
    } catch {
      // No git history (e.g. a source archive): the page omits the date.
    }
    lastCommitDates.set(file, date)
  }
  return lastCommitDates.get(file)
}

export function renderOperation(o: ApiOperation): string {
  const lastUpdated = specLastUpdated(o.file)
  const frontmatter = yaml.dump(
    {
      title: o.summary,
      description: metaDescription(o),
      ...(lastUpdated && { lastUpdated }),
      editUrl: false
    },
    { lineWidth: -1 }
  )
  const servers = o.op.servers ?? SPEC_SERVERS[o.file]
  const url = `${servers[0]?.url ?? ''}${o.path === '/' ? '' : o.path}`

  const lines = [
    '---',
    frontmatter.trimEnd(),
    '---',
    '',
    '<!-- Generated from open-payments-specifications by src/lib/api-markdown.ts. Do not edit. -->',
    '',
    '```http',
    `${o.method.toUpperCase()} ${url}`,
    '```',
    '',
    `${o.specTitle} · Operation ID: ${code(o.operationId)} · [Open in the interactive API explorer](${scalarUrl(o)})`,
    ''
  ]
  if (o.op.description?.trim()) lines.push(o.op.description.trim(), '')
  lines.push(
    ...renderAuthorization(o),
    ...renderParameters(o),
    ...renderRequestBody(o),
    ...renderResponses(o)
  )
  return (
    lines
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trimEnd() + '\n'
  )
}
