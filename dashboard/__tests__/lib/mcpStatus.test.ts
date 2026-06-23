import { describe, expect, it } from 'vitest'
import { inspectMcpStatus } from '../../lib/mcpStatus'

const SAMPLE = [
  'firecrawl: npx -y firecrawl-mcp - ✓ Connected',
  'notion: https://mcp.notion.com/mcp (HTTP) - ✗ Needs authentication',
].join('\n')

describe('inspectMcpStatus', () => {
  it('maps a connected server to connected', () => {
    const [s] = inspectMcpStatus(['firecrawl'], { listMcp: () => SAMPLE })
    expect(s).toEqual({ id: 'firecrawl', tier: 'key', state: 'connected' })
  })

  it('maps a registered-but-unauthed server to needs-auth', () => {
    const [s] = inspectMcpStatus(['notion'], { listMcp: () => SAMPLE })
    expect(s.state).toBe('needs-auth')
    expect(s.tier).toBe('auto')
  })

  it('maps an absent server to not-installed', () => {
    const [s] = inspectMcpStatus(['figma'], { listMcp: () => SAMPLE })
    expect(s.state).toBe('not-installed')
  })

  it('always reports manual-tier ids as manual regardless of cli output', () => {
    const [s] = inspectMcpStatus(['gmail'], { listMcp: () => '' })
    expect(s).toEqual({ id: 'gmail', tier: 'manual', state: 'manual' })
  })

  it('reports unknown ids as manual (graceful fallback)', () => {
    const [s] = inspectMcpStatus(['nope'], { listMcp: () => '' })
    expect(s).toEqual({ id: 'nope', tier: 'manual', state: 'manual' })
  })

  it('preserves input order and length', () => {
    const result = inspectMcpStatus(['firecrawl', 'figma', 'gmail'], { listMcp: () => SAMPLE })
    expect(result.map((r) => r.id)).toEqual(['firecrawl', 'figma', 'gmail'])
  })
})
