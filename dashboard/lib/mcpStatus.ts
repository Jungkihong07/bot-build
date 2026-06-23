import { spawnSync } from 'child_process'
import { resolveCliPath } from './cli'
import { catalogEntry, type McpTier } from './mcpCatalog'

export type McpState =
  | 'not-installed' | 'installing' | 'needs-auth' | 'connected' | 'failed' | 'manual'

export interface McpConnectionStatus {
  id: string
  tier: McpTier
  state: McpState
  detail?: string
}

export interface InspectMcpDeps {
  listMcp?: () => string
  cliPath?: string
}

// Find the `claude mcp list` line for a server id. Lines look like:
//   "firecrawl: npx -y firecrawl-mcp - ✓ Connected"
//   "notion: https://mcp.notion.com/mcp (HTTP) - ✗ Needs authentication"
function lineFor(id: string, lines: string[]): string | undefined {
  return lines.find((l) => l.trim().startsWith(`${id}:`) || l.trim().startsWith(`${id} `))
}

export function inspectMcpStatus(ids: string[], deps: InspectMcpDeps = {}): McpConnectionStatus[] {
  const cliPath = deps.cliPath ?? resolveCliPath()
  const listMcp = deps.listMcp ?? (() => {
    const r = spawnSync(cliPath, ['mcp', 'list'], { encoding: 'utf-8' })
    return r.status === 0 ? (r.stdout ?? '') : ''
  })
  const lines = listMcp().split('\n')

  return ids.map((id) => {
    const entry = catalogEntry(id)
    const tier: McpTier = entry?.tier ?? 'manual'
    if (!entry || tier === 'manual') {
      return { id, tier, state: 'manual' as const }
    }
    const line = lineFor(id, lines)
    if (!line) return { id, tier, state: 'not-installed' as const }
    const connected = /✓|connected/i.test(line)
    return { id, tier, state: connected ? ('connected' as const) : ('needs-auth' as const) }
  })
}
