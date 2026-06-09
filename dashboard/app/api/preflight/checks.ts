import { existsSync, readFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import type { PreflightResult } from '../../../lib/types'

const DISCORD_DIR = join(homedir(), '.claude', 'channels', 'discord')

function readJson(path: string): Record<string, unknown> | null {
  try {
    return JSON.parse(readFileSync(path, 'utf-8')) as Record<string, unknown>
  } catch {
    return null
  }
}

export function checkSymlink(): boolean {
  return existsSync(join(homedir(), '.claude', 'skills', 'bot-build'))
}

export function checkToken(): boolean {
  const envPath = join(DISCORD_DIR, '.env')
  if (!existsSync(envPath)) return false

  return readFileSync(envPath, 'utf-8')
    .split('\n')
    .some((line) => line.trim().startsWith('DISCORD_BOT_TOKEN=') && line.split('=')[1]?.trim())
}

export function checkChatId(): PreflightResult['chatId'] {
  const accessPath = join(DISCORD_DIR, 'access.json')
  if (!existsSync(accessPath)) return { ok: false, senderId: null }

  const data = readJson(accessPath)
  const allowFrom = Array.isArray(data?.allowFrom) ? data.allowFrom : []
  const senderId = typeof allowFrom[0] === 'string' ? allowFrom[0] : null
  if (!senderId) return { ok: false, senderId: null }

  return {
    ok: existsSync(join(DISCORD_DIR, 'approved', senderId)),
    senderId,
  }
}

export function checkDmPolicy(): PreflightResult['dmPolicy'] {
  const accessPath = join(DISCORD_DIR, 'access.json')
  if (!existsSync(accessPath)) return null

  const data = readJson(accessPath)
  return data?.dmPolicy === 'allowlist' || data?.dmPolicy === 'pairing' || data?.dmPolicy === 'disabled'
    ? data.dmPolicy
    : null
}

export function runPreflight(): PreflightResult {
  return {
    symlink: checkSymlink(),
    token: checkToken(),
    chatId: checkChatId(),
    dmPolicy: checkDmPolicy(),
  }
}
