import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { AstroIntegration } from 'astro'
import { listOperations, operationUrl } from './api-operations.js'
import { renderOperation } from './api-markdown.js'

// Writes one Markdown page per API operation into the docs collection, at
// src/content/docs/apis/<server>/operations/<operationId>.md, before Astro
// syncs content. Starlight then builds them like any other page. The folder is
// generated on every run and gitignored: edit the specs or api-markdown.ts,
// not the files.
//
// There is deliberately no apis/index.md: /apis/ is the Scalar explorer in
// src/pages/apis/index.astro.
export function apiReferencePages(): AstroIntegration {
  return {
    name: 'open-payments-api-reference-pages',
    hooks: {
      'astro:config:setup': ({ config, logger }) => {
        const outDir = fileURLToPath(
          new URL('./src/content/docs/apis/', config.root)
        )
        rmSync(outDir, { recursive: true, force: true })
        const operations = listOperations()
        for (const operation of operations) {
          const file = `${outDir}${operationUrl(operation)
            .replace(/^\/apis\//, '')
            .replace(/\/$/, '')}.md`
          mkdirSync(dirname(file), { recursive: true })
          writeFileSync(file, renderOperation(operation))
        }
        logger.info(`Generated ${operations.length} API reference pages`)
      }
    }
  }
}
