import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { mkdir } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { provisionBot, restartChannelsSession } from '../../lib/provisioner'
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
      pid: null,
    })

    const claudeMd = readFileSync(join(root, 'CLAUDE.md'), 'utf-8')
    const settings = JSON.parse(readFileSync(join(root, '.claude', 'settings.json'), 'utf-8')) as {
      permissions: { allow: string[]; deny: string[]; ask: string[] }
    }

    expect(claudeMd).toContain('Keep this manual section.')
    expect(claudeMd).toContain('<!-- BOT-BUILD:GENERATED:START -->')
    expect(claudeMd).toContain('팀장님')
    expect(claudeMd).toContain('트렌드와 경쟁사 변경사항 요약')
    expect(settings.permissions.allow).toEqual(['mcp__gmail__search_threads', 'mcp__firecrawl__search'])
    expect(settings.permissions.deny).toEqual(['mcp__gmail__delete_*', 'mcp__notion__*delete*'])
    expect(settings.permissions.ask).toContain('mcp__gmail__send_*')
    expect(result.logs).toContain('[9/9] channels 세션 확인 완료')
    expect(result.logs).toContain('봇 준비 완료')
    expect(result.files).toContain('CLAUDE.md')
    expect(result.files).toContain('.claude/settings.json')
  })

  it('drops prose policy labels so only valid tool matchers reach settings.json', async () => {
    tempRoot = mkdtempSync(join(tmpdir(), 'bot-provisioner-'))
    await mkdir(join(tempRoot, '.claude'), { recursive: true })
    writeFileSync(join(tempRoot, 'CLAUDE.md'), '# Existing Bot\n', 'utf-8')
    // pre-existing file already polluted with a Korean prose label from an earlier run
    writeFileSync(
      join(tempRoot, '.claude', 'settings.json'),
      JSON.stringify({ permissions: { allow: [], deny: ['콘텐츠 삭제'], ask: [] } }, null, 2),
      'utf-8',
    )

    provisionBot(tempRoot, {
      ...defaultWizardFormData,
      permissions: {
        allow: ['mcp__gmail__search_*'],
        approvalRequired: ['발송', 'mcp__gmail__send_*'],
        deny: ['브랜드 가이드 변경', 'mcp__gmail__delete_*'],
      },
    })

    const settings = JSON.parse(readFileSync(join(tempRoot, '.claude', 'settings.json'), 'utf-8')) as {
      permissions: { allow: string[]; deny: string[]; ask: string[] }
    }

    expect(settings.permissions.deny).toEqual(['mcp__gmail__delete_*'])
    expect(settings.permissions.deny).not.toContain('브랜드 가이드 변경')
    expect(settings.permissions.deny).not.toContain('콘텐츠 삭제')
    expect(settings.permissions.ask).toEqual(['mcp__gmail__send_*'])
    expect(settings.permissions.allow).toEqual(['mcp__gmail__search_*'])
  })

  it('skips system activation when no activation deps are passed', async () => {
    const root = await makeRoot()

    const result = provisionBot(root, { ...defaultWizardFormData, preset: 'Z' })

    expect(result.logs).toContain('[5/9] OPERATIONS.md 설치 건너뜀 (활성화 비활성)')
    expect(result.logs).toContain('[6/9] launchd 스케줄 건너뜀 (활성화 비활성)')
    expect(result.logs).toContain('[7/9] cron 즉시 알림 폴링 건너뜀 (활성화 비활성)')
    expect(result.logs).toContain('[8/9] Discord access 채널 정책 건너뜀 (활성화 비활성)')
  })

  it('runs system activation through injected deps without touching the real machine', async () => {
    const root = await makeRoot()
    const home = mkdtempSync(join(tmpdir(), 'bot-home-'))
    await mkdir(join(home, '.claude', 'channels', 'discord'), { recursive: true })
    writeFileSync(
      join(home, '.claude', 'channels', 'discord', 'access.json'),
      JSON.stringify({ dmPolicy: 'allowlist', groups: {} }, null, 2),
      'utf-8',
    )

    const load = vi.fn()
    const writeCrontab = vi.fn()

    try {
      const result = provisionBot(
        root,
        {
          ...defaultWizardFormData,
          preset: 'Z',
          routeMode: 'channels',
          channelIds: ['111', '222'],
          tasks: { daily: '데일리 브리핑', weekly: '위클리 리포트', instant: 'VIP 알림' },
        },
        { channelsRunning: true, channelsCwd: root, pid: null },
        {
          operations: { homeDir: home },
          launchd: { homeDir: home, load },
          cron: { readCrontab: () => '', writeCrontab },
          access: { homeDir: home, now: () => new Date('2026-06-23T01:02:03Z') },
        },
      )

      expect(result.logs).toContain('[5/9] OPERATIONS.md 설치 완료')
      expect(result.logs).toContain('[6/9] launchd 스케줄 설치 완료')
      expect(result.logs).toContain('[7/9] cron 즉시 알림 폴링 등록 완료')
      expect(result.logs).toContain('[8/9] Discord access 채널 정책 반영 완료')
      expect(load).toHaveBeenCalledTimes(2)
      expect(writeCrontab).toHaveBeenCalledTimes(1)
      expect(result.files).toContain('~/.claude/channels/discord/OPERATIONS.md')
      expect(readFileSync(join(home, '.claude', 'channels', 'discord', 'OPERATIONS.md'), 'utf-8')).toContain('봇 운영 매뉴얼')

      const access = JSON.parse(readFileSync(join(home, '.claude', 'channels', 'discord', 'access.json'), 'utf-8')) as {
        groups: Record<string, unknown>
      }
      expect(Object.keys(access.groups)).toEqual(expect.arrayContaining(['111', '222']))
    } finally {
      rmSync(home, { recursive: true, force: true })
    }
  })

  it('merges pre-existing permissions.ask with new approvalRequired entries', async () => {
    tempRoot = mkdtempSync(join(tmpdir(), 'bot-provisioner-'))
    await mkdir(join(tempRoot, '.claude'), { recursive: true })
    writeFileSync(join(tempRoot, 'CLAUDE.md'), '# Existing Bot\n', 'utf-8')
    writeFileSync(
      join(tempRoot, '.claude', 'settings.json'),
      JSON.stringify({
        permissions: {
          allow: ['mcp__firecrawl__search'],
          deny: [],
          ask: ['mcp__existing__pattern'],
        },
      }, null, 2),
      'utf-8',
    )

    provisionBot(tempRoot, {
      ...defaultWizardFormData,
      permissions: {
        allow: [],
        approvalRequired: ['mcp__gmail__send_*'],
        deny: [],
      },
    })

    const settings = JSON.parse(readFileSync(join(tempRoot, '.claude', 'settings.json'), 'utf-8')) as {
      permissions: { ask: string[] }
    }

    expect(settings.permissions.ask).toContain('mcp__existing__pattern')
    expect(settings.permissions.ask).toContain('mcp__gmail__send_*')
  })

  it('logs mcp connection summary when an inspector is provided', async () => {
    const root = await makeRoot()
    const result = provisionBot(
      root,
      { ...defaultWizardFormData, preset: 'Z', mcps: ['firecrawl'] },
      undefined,
      undefined,
      { inspectMcp: () => [{ id: 'firecrawl', tier: 'key', state: 'connected' }] },
    )
    expect(result.logs.some((l) => l.includes('firecrawl=connected'))).toBe(true)
  })
})

describe('restartChannelsSession', () => {
  it('skips when no channels session is running or pid is null', () => {
    const kill = vi.fn()
    const spawnDetached = vi.fn()

    expect(
      restartChannelsSession('/root', { channelsRunning: false, channelsCwd: null, pid: null }, { kill, spawnDetached }),
    ).toEqual(['channels 세션 재시작 건너뜀 - 실행 중 세션 없음'])
    expect(
      restartChannelsSession('/root', { channelsRunning: true, channelsCwd: '/root', pid: null }, { kill, spawnDetached }),
    ).toEqual(['channels 세션 재시작 건너뜀 - 실행 중 세션 없음'])

    expect(kill).not.toHaveBeenCalled()
    expect(spawnDetached).not.toHaveBeenCalled()
  })

  it('kills the existing pid and spawns a new session when running', () => {
    const kill = vi.fn()
    const spawnDetached = vi.fn()

    const logs = restartChannelsSession(
      '/root',
      { channelsRunning: true, channelsCwd: '/root', pid: 4242 },
      { kill, spawnDetached },
    )

    expect(kill).toHaveBeenCalledWith(4242, 'SIGTERM')
    expect(spawnDetached).toHaveBeenCalledWith('/root')
    expect(logs).toEqual(['기존 channels 세션 종료 신호 전송 (pid 4242)', '새 channels 세션 Terminal 창에서 2초 후 기동 - cwd /root'])
  })
})
