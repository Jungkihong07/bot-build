import { existsSync, readFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import type { WizardFormData } from './types'

export interface DiscordConfig {
  token: string | null
  channelId: string | null
}

export interface NotifyDeps {
  homeDir?: string
  fetchFn?: typeof fetch
}

export interface NotifyResult {
  ok: boolean
  status?: number
  error?: string
  logs: string[]
}

export function readDiscordConfig(homeDir?: string): DiscordConfig {
  const home = homeDir ?? homedir()
  const discordDir = join(home, '.claude', 'channels', 'discord')

  let token: string | null = null
  let channelId: string | null = null

  try {
    const envPath = join(discordDir, '.env')
    if (existsSync(envPath)) {
      const lines = readFileSync(envPath, 'utf-8').split('\n')
      const line = lines.find((l) => l.startsWith('DISCORD_BOT_TOKEN='))
      if (line) {
        const value = line.slice('DISCORD_BOT_TOKEN='.length).trim()
        token = value || null
      }
    }
  } catch {
    token = null
  }

  try {
    const chatIdPath = join(discordDir, 'dm-chatid.txt')
    if (existsSync(chatIdPath)) {
      const value = readFileSync(chatIdPath, 'utf-8').trim()
      channelId = value || null
    }
  } catch {
    channelId = null
  }

  return { token, channelId }
}

export function composeDeployMessage(formData: WizardFormData): string {
  const preset = formData.preset ?? '직접 설계'
  const daily = formData.tasks.daily || '미설정'
  return (
    `✅ 봇 설정이 배포되었습니다.\n` +
    `• 프리셋: ${preset}\n` +
    `• 매일: ${daily}\n` +
    `• 권한 자동 적용 완료\n` +
    `지금부터 설정된 페르소나로 동작합니다.`
  )
}

export async function notifyDeployment(
  formData: WizardFormData,
  deps?: NotifyDeps,
): Promise<NotifyResult> {
  const config = readDiscordConfig(deps?.homeDir)

  if (!config.token || !config.channelId) {
    return {
      ok: false,
      error: 'discord token 또는 dm-chatid 없음',
      logs: ['Discord 배포 알림 건너뜀 - 토큰/채널 ID 없음'],
    }
  }

  const fetchFn = deps?.fetchFn ?? fetch
  const url = `https://discord.com/api/v10/channels/${config.channelId}/messages`
  const content = composeDeployMessage(formData)

  try {
    const res = await fetchFn(url, {
      method: 'POST',
      headers: {
        Authorization: `Bot ${config.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content }),
    })

    if (res.ok) {
      return { ok: true, status: res.status, logs: ['Discord 배포 완료 알림 전송됨 ✅'] }
    }

    const detail = await res.text()
    return {
      ok: false,
      status: res.status,
      error: detail,
      logs: [`Discord 알림 전송 실패 (HTTP ${res.status})`],
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    return {
      ok: false,
      error: message,
      logs: [`Discord 알림 전송 오류: ${message}`],
    }
  }
}
