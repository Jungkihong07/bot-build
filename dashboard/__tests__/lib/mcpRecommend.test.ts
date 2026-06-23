import { describe, expect, it } from 'vitest'
import { recommendMcpsFromTasks } from '../../lib/mcpRecommend'
import { MCP_PERMISSION_RECOMMENDATIONS } from '../../lib/mcpPermissions'

const KNOWN_MCP_IDS = Object.keys(MCP_PERMISSION_RECOMMENDATIONS)

describe('recommendMcpsFromTasks', () => {
  it('returns gmail for mail-related daily task', () => {
    const result = recommendMcpsFromTasks({
      daily: '매일 받은편지함 새 메일 요약',
      weekly: '',
      instant: '',
    })
    expect(result).toContain('gmail')
  })

  it('returns both calendar and gmail in map order for combined task', () => {
    const result = recommendMcpsFromTasks({
      daily: '오늘 일정과 새 메일 통합 브리핑',
      weekly: '',
      instant: '',
    })
    expect(result).toContain('gmail')
    expect(result).toContain('calendar')
    // gmail appears before calendar in MCP_KEYWORD_MAP
    expect(result.indexOf('gmail')).toBeLessThan(result.indexOf('calendar'))
  })

  it('returns firecrawl and notion for trend/organization task', () => {
    const result = recommendMcpsFromTasks({
      daily: '노션에 트렌드 정리',
      weekly: '',
      instant: '',
    })
    expect(result).toContain('firecrawl')
    expect(result).toContain('notion')
  })

  it('returns empty array for all-empty tasks', () => {
    const result = recommendMcpsFromTasks({ daily: '', weekly: '', instant: '' })
    expect(result).toEqual([])
  })

  it('dedupes even when a keyword appears in multiple fields', () => {
    const result = recommendMcpsFromTasks({
      daily: '메일 확인',
      weekly: '메일 정리',
      instant: '이메일 답장',
    })
    const gmailCount = result.filter((id) => id === 'gmail').length
    expect(gmailCount).toBe(1)
  })

  it('only returns known MCP ids', () => {
    const result = recommendMcpsFromTasks({
      daily: '메일, 일정, 노션, 트렌드, 시트, sns, ga4, 광고, google ads, 유튜브, figma',
      weekly: '',
      instant: '',
    })
    for (const id of result) {
      expect(KNOWN_MCP_IDS).toContain(id)
    }
  })
})
