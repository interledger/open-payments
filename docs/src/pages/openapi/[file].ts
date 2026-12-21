import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { APIRoute, GetStaticPaths } from 'astro'
import { SPEC_DIR } from '../../lib/spec-dir.js'
import {
  SPEC_FILES,
  buildMergedSpec,
  mergeSpecs
} from '../../lib/merge-specs.js'

// Publishes the OpenAPI specs at stable URLs under /openapi/, regenerated from
// open-payments-specifications on every build. The Content-Type set here only
// applies to the dev server. The static build writes plain files, so Netlify
// sets the production headers (see netlify.toml).

const YAML = 'application/yaml; charset=utf-8'
const JSON_TYPE = 'application/json; charset=utf-8'

const files: Record<string, { type: string; body: () => string }> = {
  'open-payments.yaml': { type: YAML, body: mergeSpecs },
  'open-payments.json': {
    type: JSON_TYPE,
    body: () => JSON.stringify(buildMergedSpec(), null, 2)
  },
  // The individual specs are served unchanged: they are the canonical source.
  ...Object.fromEntries(
    SPEC_FILES.map((name) => [
      name,
      {
        type: YAML,
        body: () => readFileSync(resolve(SPEC_DIR, name), 'utf-8')
      }
    ])
  )
}

export const getStaticPaths = (() =>
  Object.keys(files).map((file) => ({
    params: { file }
  }))) satisfies GetStaticPaths

export const GET: APIRoute = ({ params }) => {
  const entry = files[params.file as string]
  return new Response(entry.body(), {
    headers: { 'Content-Type': entry.type }
  })
}
