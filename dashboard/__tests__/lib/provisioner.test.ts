import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { mkdir } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import { afterEach, describe, expect, it } from 'vitest'
import { provisionBot } from '../../lib/provisioner'
import { defaultWizardFormData } from '../../lib/types'

let tempRoot: string | null = null

async function makeRoot() {
  tempRoot = mkdtempSync(join(tmpdir(), 'bot-provisioner-'))
  await mkdir(join(tempRoot, '.claude'), { recursive: true })
  writeFileSync(join(tempRoot, 'CLAUDE.md'), '# Existing Bot\n\nKeep this manual section.\n', 'utf-8')
  writeFileSync(
    join(tempRoot, '.claude', 'settings.json'),
    JSON.stringify({ permissions: { allow: ['mcp__gmail__search_threads'], deny: ['mcp__gmail__delete_*'] } }, null, 2),
    'utf-8',
  )
  return tempRoot
}

describe('provisionBot', () => {
  afterEach(() => {
    if (tempRoot) rmSync(tempRoot, { recursive: true, force: true })
    tempRoot = null
  })

  it('writes bot runtime files without relying on claude print mode', async () => {
    const root = await makeRoot()

    const result = provisionBot(root, {
      ...defaultWizardFormData,
      preset: 'Z',
      persona: {
        signature: '팀장님',
        tone: 'subordinate',
        language: 'mixed',
        maxLines: 8,
      },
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
      mcps: ['firecrawl', 'gmail'],
    }, {
      channelsRunning: true,
      channelsCwd: root,
    })

    const claudeMd = readFileSync(join(root, 'CLAUDE.md'), 'utf-8')
    const settings = JSON.parse(readFileSync(join(root, '.claude', 'settings.json'), 'utf-8')) as {
      permissions: { allow: string[]; deny: string[] }
    }

    expect(claudeMd).toContain('Keep this manual section.')
    expect(claudeMd).toContain('<!-- BOT-BUILD:GENERATED:START -->')
    expect(claudeMd).toContain('팀장님')
    expect(claudeMd).toContain('트렌드와 경쟁사 변경사항 요약')
    expect(settings.permissions.allow).toEqual(['mcp__gmail__search_threads', 'mcp__firecrawl__search'])
    expect(settings.permissions.deny).toEqual(['mcp__gmail__delete_*', 'mcp__notion__*delete*'])
    expect(result.logs).toContain('[6/6] channels 세션 확인 완료')
    expect(result.logs).toContain('봇 준비 완료')
    expect(result.files).toContain('CLAUDE.md')
    expect(result.files).toContain('.claude/settings.json')
  })
})
