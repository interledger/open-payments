import type { HttpMethod } from './http-methods.js'
import {
  SPEC_FILES,
  SPEC_TITLES,
  listOperations,
  scalarUrl
} from './api-operations.js'

interface SidebarBadge {
  text: string
  variant: 'note' | 'success' | 'caution' | 'danger'
}

const METHOD_BADGE: Record<HttpMethod, SidebarBadge> = {
  get: { text: 'GET', variant: 'note' },
  post: { text: 'POST', variant: 'success' },
  put: { text: 'PUT', variant: 'caution' },
  patch: { text: 'PATCH', variant: 'caution' },
  delete: { text: 'DELETE', variant: 'danger' }
}

interface SidebarLinkItem {
  label: string
  badge: SidebarBadge
  link: string
}

interface SidebarTagGroup {
  label: string
  collapsed: boolean
  items: SidebarLinkItem[]
}

interface SidebarSpecGroup {
  label: string
  collapsed: boolean
  items: SidebarTagGroup[]
}

function formatTag(tag: string): string {
  return tag.charAt(0).toUpperCase() + tag.slice(1).replace(/-/g, ' ')
}

// Server → tag → operation, linking into the Scalar explorer at /apis/. The
// static page of each operation (see api-pages-integration.ts) is not listed
// here: it is the fallback for readers without JavaScript and for crawlers.
export function generateApiSidebar(): SidebarSpecGroup[] {
  const operations = listOperations()
  return SPEC_FILES.map((file) => {
    const byTag = new Map<string, SidebarLinkItem[]>()
    for (const o of operations) {
      if (o.file !== file) continue
      if (!byTag.has(o.tag)) byTag.set(o.tag, [])
      byTag.get(o.tag)?.push({
        label: o.summary,
        badge: METHOD_BADGE[o.method],
        link: scalarUrl(o)
      })
    }
    return {
      label: SPEC_TITLES[file],
      collapsed: true,
      items: [...byTag].map(([tag, items]) => ({
        label: formatTag(tag),
        collapsed: true,
        items
      }))
    }
  })
}
