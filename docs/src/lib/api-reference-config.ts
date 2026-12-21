import type { createApiReference } from '@scalar/api-reference'
import { buildMergedSpec } from './merge-specs.js'
import scalarSidebarCss from '../styles/scalar-api-reference.css?raw'

// Derived from the function this config is passed to. `@scalar/api-reference`
// re-exports `ApiReferenceConfiguration`, but some keys used here (`agent`)
// live on the source-aware variant that it does not re-export.
type ScalarConfiguration = Parameters<typeof createApiReference>[1]

// Shown on the introduction only. The published files under /openapi/ keep the
// plain description, so a downloaded spec doesn't point back at itself.
const SPEC_LINKS = `

## OpenAPI specifications

The specification behind this reference is published at stable URLs, regenerated on every build:

- All servers, merged: [open-payments.yaml](/openapi/open-payments.yaml) · [open-payments.json](/openapi/open-payments.json)
- Authorization server: [auth-server.yaml](/openapi/auth-server.yaml)
- Resource server: [resource-server.yaml](/openapi/resource-server.yaml)
- Wallet address server: [wallet-address-server.yaml](/openapi/wallet-address-server.yaml)`

function scalarDocument() {
  const doc = buildMergedSpec()
  doc.info.description = (doc.info.description ?? '') + SPEC_LINKS
  return doc
}

export function getApiReferenceConfig(): ScalarConfiguration {
  return {
    content: scalarDocument(),
    hideClientButton: true,
    hideTestRequestButton: true,
    isEditable: false,
    mcp: { disabled: true },
    agent: { disabled: true },
    documentDownloadType: 'both',
    // Defaults to 'localhost', which puts a Configure/Share/Deploy bar over
    // the reference during local development. Those controls drive Scalar's
    // hosted platform, which this published reference does not use.
    showDeveloperTools: 'never',
    // Scalar otherwise loads Inter and JetBrains Mono from fonts.scalar.com at
    // runtime. The docs set no webfont of their own, so turning this off both
    // drops the third-party request and matches the type on the two sites.
    withDefaultFonts: false,
    customCss: scalarSidebarCss
  }
}
