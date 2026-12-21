import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as yaml from 'js-yaml'
import type { OpenAPIV3_1 } from 'openapi-types'
import { SPEC_DIR } from './spec-dir.js'
import { HTTP_METHODS, type HttpMethod } from './http-methods.js'

// The source specs, in the order they are merged and listed in the sidebar.
// Also published unchanged under /openapi/ (see src/pages/openapi/[file].ts).
export const SPEC_FILES = [
  'auth-server.yaml',
  'resource-server.yaml',
  'wallet-address-server.yaml'
] as const

export type SpecFile = (typeof SPEC_FILES)[number]

export const SPEC_TITLES: Record<SpecFile, string> = {
  'auth-server.yaml': 'Auth server',
  'resource-server.yaml': 'Resource server',
  'wallet-address-server.yaml': 'Wallet address server'
}

// One server per spec, agreed with Max on 2026-09-28. The specs list several
// each, which read as examples rather than deployments, and the extras only
// widened the server picker without making any sample more useful. Drop this
// override once the specs themselves carry a single server.
export const SPEC_SERVERS: Record<SpecFile, OpenAPIV3_1.ServerObject[]> = {
  'auth-server.yaml': [{ url: 'https://auth.interledger-test.dev' }],
  'resource-server.yaml': [{ url: 'https://ilp.interledger-test.dev' }],
  'wallet-address-server.yaml': [
    { url: 'https://ilp.interledger-test.dev/alice' }
  ]
}

export interface ApiOperation {
  /** Spec file the operation comes from, e.g. `resource-server.yaml`. */
  file: SpecFile
  /** URL segment for the server, e.g. `resource-server`. */
  server: string
  specTitle: string
  operationId: string
  method: HttpMethod
  path: string
  tag: string
  /** Summary in sentence case, as Scalar and the sidebar show it. */
  summary: string
  op: OpenAPIV3_1.OperationObject
  /** Parameters declared on the path item, shared by all of its methods. */
  pathParams: (OpenAPIV3_1.ParameterObject | OpenAPIV3_1.ReferenceObject)[]
  /** The spec the operation comes from, for resolving its `$ref`s. */
  doc: OpenAPIV3_1.Document
}

export function loadSpec(file: SpecFile): OpenAPIV3_1.Document {
  return yaml.load(
    readFileSync(resolve(SPEC_DIR, file), 'utf-8')
  ) as OpenAPIV3_1.Document
}

export function toSentenceCase(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

export function serverSlug(file: SpecFile): string {
  return file.replace(/\.yaml$/, '')
}

// Each spec is read on its own rather than from the merged document: `/` is a
// grant request on the authorization server for POST and a wallet address
// lookup on the wallet address server for GET, and every `$ref` resolves
// against the components of the spec it was written in.
export function listOperations(): ApiOperation[] {
  const operations: ApiOperation[] = []
  for (const file of SPEC_FILES) {
    const doc = loadSpec(file)
    for (const [path, item] of Object.entries(doc.paths ?? {})) {
      if (!item) continue
      for (const method of HTTP_METHODS) {
        const op = item[method]
        if (!op) continue
        if (!op.operationId) {
          throw new Error(
            `${file}: ${method.toUpperCase()} ${path} has no operationId, which its reference page URL is built from.`
          )
        }
        operations.push({
          file,
          server: serverSlug(file),
          specTitle: SPEC_TITLES[file],
          operationId: op.operationId,
          method,
          path,
          tag: op.tags?.[0] ?? 'other',
          summary: toSentenceCase(op.summary ?? path),
          op,
          pathParams: item.parameters ?? [],
          doc
        })
      }
    }
  }
  return operations
}

export function encodePath(path: string): string {
  return path.replace(/\{([^}]+)\}/g, '%7B$1%7D')
}

/**
 * The operation's static reference page, the fallback for readers without
 * JavaScript and for crawlers. Not /apis/<server>/operations/<operationId>/:
 * those URLs, from an older reference, redirect to Scalar (astro.config.mjs).
 */
export function operationUrl(
  o: Pick<ApiOperation, 'server' | 'operationId'>
): string {
  return `/apis/reference/${o.server}/${o.operationId}/`
}

/** The operation in the Scalar explorer at /apis/, by Scalar's own hash id. */
export function scalarUrl(
  o: Pick<ApiOperation, 'tag' | 'method' | 'path'>
): string {
  return `/apis/#tag/${o.tag}/${o.method.toUpperCase()}${encodePath(o.path)}`
}
