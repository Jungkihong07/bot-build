import { describe, expect, it, vi } from 'vitest'
import { installMcp } from '../../lib/mcpInstall'

const ok = () => ({ status: 0, stderr: '' })

describe('installMcp', () => {
  it('registers an http (auto) server and reports needsAuth', () => {
    const runAdd = vi.fn(ok)
    const out = installMcp('notion', {}, { runAdd })
    expect(runAdd).toHaveBeenCalledWith(['mcp', 'add', 'notion', '--transport', 'http', 'https://mcp.notion.com/mcp'])
    expect(out).toEqual({ id: 'notion', ok: true, needsAuth: true })
  })

  it('registers a stdio (key) server with the secret as -e env', () => {
    const runAdd = vi.fn(ok)
    const out = installMcp('firecrawl', { FIRECRAWL_API_KEY: 'sk-123' }, { runAdd })
    expect(runAdd).toHaveBeenCalledWith(['mcp', 'add', 'firecrawl', '-e', 'FIRECRAWL_API_KEY=sk-123', '--', 'npx', '-y', 'firecrawl-mcp'])
    expect(out).toEqual({ id: 'firecrawl', ok: true, needsAuth: false })
  })

  it('refuses a key server when the required secret is missing', () => {
    const runAdd = vi.fn(ok)
    const out = installMcp('firecrawl', {}, { runAdd })
    expect(runAdd).not.toHaveBeenCalled()
    expect(out.ok).toBe(false)
    expect(out.needsAuth).toBe(true)
    expect(out.error).toContain('FIRECRAWL_API_KEY')
  })

  it('does nothing for a manual server', () => {
    const runAdd = vi.fn(ok)
    const out = installMcp('gmail', {}, { runAdd })
    expect(runAdd).not.toHaveBeenCalled()
    expect(out).toEqual({ id: 'gmail', ok: false, needsAuth: false, error: 'manual' })
  })

  it('surfaces the cli error on a failed add', () => {
    const runAdd = vi.fn(() => ({ status: 1, stderr: 'boom' }))
    const out = installMcp('notion', {}, { runAdd })
    expect(out).toEqual({ id: 'notion', ok: false, needsAuth: false, error: 'boom' })
  })

  it('rejects an unknown id', () => {
    const out = installMcp('nope', {}, { runAdd: vi.fn(ok) })
    expect(out.ok).toBe(false)
    expect(out.error).toBeDefined()
  })

  it('never echoes the secret value in the outcome', () => {
    const out = installMcp('firecrawl', { FIRECRAWL_API_KEY: 'sk-secret' }, { runAdd: ok })
    expect(JSON.stringify(out)).not.toContain('sk-secret')
  })
})
