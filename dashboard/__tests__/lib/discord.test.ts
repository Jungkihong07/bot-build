import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readDiscordConfig, composeDeployMessage, notifyDeployment } from '../../lib/discord'
import { defaultWizardFormData } from '../../lib/types'

let tempHomeDir: string | null = null

afterEach(() => {
  if (tempHomeDir) rmSync(tempHomeDir, { recursive: true, force: true })
  tempHomeDir = null
  vi.restoreAllMocks()
})

function makeDiscordDir(home: string): string {
  const dir = join(home, '.claude', 'channels', 'discord')
  mkdirSync(dir, { recursive: true })
  return dir
}

describe('readDiscordConfig', () => {
  it('parses token and channelId from temp home files', () => {
    tempHomeDir = mkdtempSync(join(tmpdir(), 'discord-home-'))
    const dir = makeDiscordDir(tempHomeDir)
    writeFileSync(join(dir, '.env'), 'DISCORD_BOT_TOKEN=my-secret-token\n', 'utf-8')
    writeFileSync(join(dir, 'dm-chatid.txt'), '1508786122388537354\n', 'utf-8')

    const config = readDiscordConfig(tempHomeDir)
    expect(config.token).toBe('my-secret-token')
    expect(config.channelId).toBe('1508786122388537354')
  })

  it('returns nulls when files are absent', () => {
    tempHomeDir = mkdtempSync(join(tmpdir(), 'discord-home-'))
    // discord dir does not exist at all

    const config = readDiscordConfig(tempHomeDir)
    expect(config.token).toBeNull()
    expect(config.channelId).toBeNull()
  })

  it('returns null token when .env has no DISCORD_BOT_TOKEN line', () => {
    tempHomeDir = mkdtempSync(join(tmpdir(), 'discord-home-'))
    const dir = makeDiscordDir(tempHomeDir)
    writeFileSync(join(dir, '.env'), 'OTHER_VAR=something\n', 'utf-8')
    writeFileSync(join(dir, 'dm-chatid.txt'), '999888777\n', 'utf-8')

    const config = readDiscordConfig(tempHomeDir)
    expect(config.token).toBeNull()
    expect(config.channelId).toBe('999888777')
  })
})

describe('composeDeployMessage', () => {
  it('contains 배포 and the preset value', () => {
    const formData = { ...defaultWizardFormData, preset: 'A' as const }
    const msg = composeDeployMessage(formData)
    expect(msg).toContain('배포')
    expect(msg).toContain('A')
  })

  it('uses 직접 설계 when preset is null', () => {
    const formData = { ...defaultWizardFormData, preset: null }
    const msg = composeDeployMessage(formData)
    expect(msg).toContain('직접 설계')
  })

  it('shows daily task in message', () => {
    const formData = {
      ...defaultWizardFormData,
      tasks: { ...defaultWizardFormData.tasks, daily: '콘텐츠 캘린더 확인' },
    }
    const msg = composeDeployMessage(formData)
    expect(msg).toContain('콘텐츠 캘린더 확인')
  })
})

describe('notifyDeployment', () => {
  it('success: calls fetchFn with correct URL, Authorization header, and body; returns ok:true', async () => {
    tempHomeDir = mkdtempSync(join(tmpdir(), 'discord-home-'))
    const dir = makeDiscordDir(tempHomeDir)
    writeFileSync(join(dir, '.env'), 'DISCORD_BOT_TOKEN=test-token\n', 'utf-8')
    writeFileSync(join(dir, 'dm-chatid.txt'), '1234567890\n', 'utf-8')

    const fetchFn = vi.fn().mockResolvedValue({ ok: true, status: 200, text: async () => '' })

    const formData = { ...defaultWizardFormData, preset: 'A' as const }
    const result = await notifyDeployment(formData, { homeDir: tempHomeDir, fetchFn })

    expect(fetchFn).toHaveBeenCalledTimes(1)

    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://discord.com/api/v10/channels/1234567890/messages')
    expect((init.headers as Record<string, string>)['Authorization']).toBe('Bot test-token')
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json')

    const body = JSON.parse(init.body as string) as { content: string }
    const expectedContent = composeDeployMessage(formData)
    expect(body.content).toBe(expectedContent)

    expect(result.ok).toBe(true)
    expect(result.status).toBe(200)
    expect(result.logs).toContain('Discord 배포 완료 알림 전송됨 ✅')
  })

  it('missing token (no .env): fetchFn NOT called, ok:false, skip log', async () => {
    tempHomeDir = mkdtempSync(join(tmpdir(), 'discord-home-'))
    // no .env written, but provide dm-chatid
    const dir = makeDiscordDir(tempHomeDir)
    writeFileSync(join(dir, 'dm-chatid.txt'), '1234567890\n', 'utf-8')

    const fetchFn = vi.fn()

    const result = await notifyDeployment(defaultWizardFormData, { homeDir: tempHomeDir, fetchFn })

    expect(fetchFn).not.toHaveBeenCalled()
    expect(result.ok).toBe(false)
    expect(result.logs).toContain('Discord 배포 알림 건너뜀 - 토큰/채널 ID 없음')
  })

  it('HTTP failure: fetchFn returns 403; result ok:false with status 403', async () => {
    tempHomeDir = mkdtempSync(join(tmpdir(), 'discord-home-'))
    const dir = makeDiscordDir(tempHomeDir)
    writeFileSync(join(dir, '.env'), 'DISCORD_BOT_TOKEN=bad-token\n', 'utf-8')
    writeFileSync(join(dir, 'dm-chatid.txt'), '1234567890\n', 'utf-8')

    const fetchFn = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      text: async () => 'forbidden',
    })

    const result = await notifyDeployment(defaultWizardFormData, { homeDir: tempHomeDir, fetchFn })

    expect(result.ok).toBe(false)
    expect(result.status).toBe(403)
    expect(result.logs).toContain('Discord 알림 전송 실패 (HTTP 403)')
  })
})
