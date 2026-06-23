import { describe, expect, it } from 'vitest'
import { MCP_CATALOG, catalogEntry } from '../../lib/mcpCatalog'
import { MCP_KEYWORD_MAP } from '../../lib/mcpRecommend'

describe('MCP_CATALOG', () => {
  it('has an entry for every recommendable MCP id (invariant)', () => {
    for (const { mcp } of MCP_KEYWORD_MAP) {
      expect(MCP_CATALOG[mcp], `missing catalog entry: ${mcp}`).toBeDefined()
    }
  })

  it('every entry id matches its key and install method fits its tier', () => {
    for (const [key, entry] of Object.entries(MCP_CATALOG)) {
      expect(entry.id).toBe(key)
      if (entry.tier === 'auto') expect(entry.install.method).toBe('mcp-add-http')
      if (entry.tier === 'key') expect(entry.install.method).toBe('mcp-add-stdio')
      if (entry.tier === 'manual') expect(entry.install.method).toBe('manual')
    }
  })

  it('key-tier entries carry an envKey and command', () => {
    const fc = catalogEntry('firecrawl')
    expect(fc?.tier).toBe('key')
    if (fc?.install.method === 'mcp-add-stdio') {
      expect(fc.install.envKey).toBe('FIRECRAWL_API_KEY')
      expect(fc.install.command[0]).toBe('npx')
    } else {
      throw new Error('firecrawl should be stdio')
    }
  })

  it('returns undefined for unknown id', () => {
    expect(catalogEntry('nope')).toBeUndefined()
  })
})
