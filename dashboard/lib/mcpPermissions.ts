import type { PermissionsForm } from './types'
import { unique } from './array'

export const MCP_PERMISSION_RECOMMENDATIONS: Record<
  string,
  { allow: string[]; ask: string[]; deny: string[] }
> = {
  gmail: {
    allow: ['mcp__gmail__search_*', 'mcp__gmail__list_*', 'mcp__gmail__get_*', 'mcp__gmail__create_draft'],
    ask: ['mcp__gmail__send_*'],
    deny: ['mcp__gmail__delete_*', 'mcp__gmail__trash_*'],
  },
  calendar: {
    allow: ['mcp__calendar__list_*', 'mcp__calendar__get_*'],
    ask: ['mcp__calendar__create_*', 'mcp__calendar__update_*'],
    deny: ['mcp__calendar__delete_*'],
  },
  notion: {
    allow: ['mcp__notion__search', 'mcp__notion__fetch', 'mcp__notion__query_*'],
    ask: ['mcp__notion__create_*', 'mcp__notion__update_*'],
    deny: ['mcp__notion__*delete*'],
  },
  'meta-ads': {
    allow: ['mcp__meta-ads__get_*', 'mcp__meta-ads__list_*'],
    ask: ['mcp__meta-ads__create_*', 'mcp__meta-ads__update_*'],
    deny: ['mcp__meta-ads__delete_*'],
  },
  'google-ads': {
    allow: ['mcp__google-ads__get_*', 'mcp__google-ads__list_*'],
    ask: ['mcp__google-ads__create_*', 'mcp__google-ads__update_*'],
    deny: ['mcp__google-ads__delete_*'],
  },
  'google-sheets': {
    allow: ['mcp__google-sheets__read_*', 'mcp__google-sheets__get_*', 'mcp__google-sheets__list_*'],
    ask: ['mcp__google-sheets__write_*', 'mcp__google-sheets__update_*'],
    deny: ['mcp__google-sheets__delete_*'],
  },
  firecrawl: {
    allow: ['mcp__firecrawl__scrape', 'mcp__firecrawl__search', 'mcp__firecrawl__crawl', 'mcp__firecrawl__map'],
    ask: [],
    deny: ['mcp__firecrawl__delete_*'],
  },
  buffer: {
    allow: ['mcp__buffer__draft_*', 'mcp__buffer__list_*', 'mcp__buffer__get_*'],
    ask: ['mcp__buffer__publish_*', 'mcp__buffer__schedule_*'],
    deny: ['mcp__buffer__delete_*'],
  },
  ga4: {
    allow: ['mcp__ga4__run_report', 'mcp__ga4__get_*', 'mcp__ga4__list_*'],
    ask: [],
    deny: ['mcp__ga4__delete_*'],
  },
  figma: {
    allow: ['mcp__figma__get_*', 'mcp__figma__list_*'],
    ask: ['mcp__figma__create_*', 'mcp__figma__update_*'],
    deny: ['mcp__figma__delete_*'],
  },
  'youtube-data': {
    allow: ['mcp__youtube-data__get_*', 'mcp__youtube-data__list_*', 'mcp__youtube-data__search_*'],
    ask: [],
    deny: [],
  },
}

// Claude Code permission rules must be tool matchers (e.g. `mcp__gmail__send_*`,
// `Bash(npm run build)`, `Read`). Human-readable policy labels such as "브랜드 가이드 변경"
// are NOT tools — Claude Code logs "matches no known tool" and silently ignores them,
// which would leave a deny/ask policy unenforced. Keep only real tool patterns in
// settings.json; the prose labels still live in CLAUDE.md / OPERATIONS.md for humans.
export function isToolPattern(value: string): boolean {
  const v = value.trim()
  if (!v) return false
  // MCP tool rule: mcp__<server>[__<tool>] with optional wildcards
  if (/^mcp__[A-Za-z0-9_*-]+(__[A-Za-z0-9_*-]+)*$/.test(v)) return true
  // Built-in tool rule: ToolName, optionally with a (specifier)
  if (/^[A-Za-z][A-Za-z0-9]*(\(.+\))?$/.test(v)) return true
  return false
}

export function toToolPatterns(items: string[]): string[] {
  return items.filter(isToolPattern)
}

export function recommendPermissions(mcps: string[]): PermissionsForm {
  const allow: string[] = []
  const approvalRequired: string[] = []
  const deny: string[] = []

  for (const mcp of mcps) {
    const rec = MCP_PERMISSION_RECOMMENDATIONS[mcp]
    if (!rec) continue
    allow.push(...rec.allow)
    approvalRequired.push(...rec.ask)
    deny.push(...rec.deny)
  }

  return {
    allow: unique(allow),
    approvalRequired: unique(approvalRequired),
    deny: unique(deny),
  }
}

export function unknownMcps(mcps: string[]): string[] {
  return mcps.filter((mcp) => !MCP_PERMISSION_RECOMMENDATIONS[mcp])
}
