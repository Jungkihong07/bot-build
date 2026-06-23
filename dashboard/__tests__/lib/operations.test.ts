import { mkdtempSync, readFileSync, rmSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { afterEach, describe, expect, it } from 'vitest'
import { installOperationsDoc, renderOperationsDoc } from '../../lib/operations'
import { defaultWizardFormData } from '../../lib/types'

let tempHome: string | null = null

afterEach(() => {
  if (tempHome) rmSync(tempHome, { recursive: true, force: true })
  tempHome = null
})

describe('installOperationsDoc', () => {
  it('writes OPERATIONS.md to <tempHome>/.claude/channels/discord/ with correct content', () => {
    tempHome = mkdtempSync(join(tmpdir(), 'bot-operations-'))

    const formData = {
      ...defaultWizardFormData,
      tasks: {
        daily: '트렌드와 경쟁사 변경사항 요약',
        weekly: '뉴스레터 초안 생성',
        instant: '중요 메일 즉시 알림',
      },
      permissions: {
        allow: ['mcp__firecrawl__search'],
        approvalRequired: ['mcp__gmail__send_*'],
        deny: ['mcp__notion__*delete*'],
      },
    }

    const result = installOperationsDoc(formData, { homeDir: tempHome })

    const absPath = join(tempHome, '.claude', 'channels', 'discord', 'OPERATIONS.md')
    const content = readFileSync(absPath, 'utf-8')

    expect(content).toContain('봇 운영 매뉴얼')
    expect(content).toContain('트렌드와 경쟁사 변경사항 요약')
    expect(content).toContain('mcp__firecrawl__search')

    expect(result.files).toEqual(['~/.claude/channels/discord/OPERATIONS.md'])
    expect(result.logs).toEqual(['OPERATIONS.md 설치: ~/.claude/channels/discord/OPERATIONS.md'])
  })
})

describe('renderOperationsDoc', () => {
  it('is pure and deterministic for a fixed date', () => {
    const formData = {
      ...defaultWizardFormData,
      tasks: {
        daily: '매일 보고',
        weekly: '주간 정리',
        instant: '즉시 알림',
      },
      permissions: {
        allow: [],
        approvalRequired: [],
        deny: [],
      },
    }

    const result = renderOperationsDoc(formData, '2026-06-09')

    expect(result).toContain('봇 운영 매뉴얼 (2026-06-09)')
    expect(result).toContain('운영 명령')
    expect(result).toContain('매일 보고')

    // Empty arrays render as '없음'
    expect(result).toContain('자동 OK: 없음')
    expect(result).toContain('승인 필요: 없음')
    expect(result).toContain('금지: 없음')

    // Calling again with same args produces identical output
    expect(renderOperationsDoc(formData, '2026-06-09')).toBe(result)
  })

  it('uses task fallbacks when tasks are empty strings', () => {
    const result = renderOperationsDoc(defaultWizardFormData, '2026-06-09')

    expect(result).toContain('매일 업무 브리핑')
    expect(result).toContain('주간 업무 요약')
    expect(result).toContain('즉시 알림 조건 확인')
  })
})
