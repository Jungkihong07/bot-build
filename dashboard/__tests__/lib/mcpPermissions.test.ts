import { describe, expect, it } from 'vitest'
import { isToolPattern, recommendPermissions, toToolPatterns, unknownMcps } from '../../lib/mcpPermissions'

describe('isToolPattern', () => {
  it('accepts real MCP and built-in tool matchers', () => {
    expect(isToolPattern('mcp__gmail__send_*')).toBe(true)
    expect(isToolPattern('mcp__notion__*delete*')).toBe(true)
    expect(isToolPattern('mcp__google-sheets__read_*')).toBe(true)
    expect(isToolPattern('Bash')).toBe(true)
    expect(isToolPattern('Bash(npm run build)')).toBe(true)
  })

  it('rejects human-readable prose labels that Claude Code would ignore', () => {
    expect(isToolPattern('브랜드 가이드 변경')).toBe(false)
    expect(isToolPattern('발송')).toBe(false)
    expect(isToolPattern('메일 삭제')).toBe(false)
    expect(isToolPattern('SNS 게시')).toBe(false)
    expect(isToolPattern('')).toBe(false)
  })

  it('toToolPatterns keeps only valid matchers', () => {
    expect(toToolPatterns(['mcp__gmail__delete_*', '콘텐츠 삭제', 'Read', 'Figma 작업'])).toEqual([
      'mcp__gmail__delete_*',
      'Read',
    ])
  })
})

describe('recommendPermissions', () => {
  it('merges allow/ask/deny across selected mcps', () => {
    const rec = recommendPermissions(['gmail', 'firecrawl'])

    expect(rec.allow).toContain('mcp__gmail__search_*')
    expect(rec.allow).toContain('mcp__firecrawl__scrape')
    expect(rec.approvalRequired).toContain('mcp__gmail__send_*')
    expect(rec.deny).toContain('mcp__gmail__delete_*')
    expect(rec.deny).toContain('mcp__firecrawl__delete_*')
  })

  it('dedupes when the same mcp is selected twice', () => {
    const rec = recommendPermissions(['gmail', 'gmail'])

    expect(rec.allow).toEqual(Array.from(new Set(rec.allow)))
    expect(rec.approvalRequired).toEqual(Array.from(new Set(rec.approvalRequired)))
    expect(rec.deny).toEqual(Array.from(new Set(rec.deny)))
  })

  it('ignores unknown mcp ids', () => {
    const rec = recommendPermissions(['somecustom'])

    expect(rec.allow).toEqual([])
    expect(rec.approvalRequired).toEqual([])
    expect(rec.deny).toEqual([])
  })
})

describe('unknownMcps', () => {
  it('returns only mcps without a recommendation entry', () => {
    expect(unknownMcps(['gmail', 'somecustom'])).toEqual(['somecustom'])
  })
})
