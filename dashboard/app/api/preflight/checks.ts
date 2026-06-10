import { spawnSync } from 'child_process'
import { existsSync, readFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import type { PreflightResult } from '../../../lib/types'

const DISCORD_DIR = join(homedir(), '.claude', 'channels', 'discord')
const AUTH_STATUS_TIMEOUT_MS = 5_000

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

function claudeCliPath(): string {
  return process.env.CLAUDE_CLI_PATH ?? 'claude'
}

function parseAuthStatus(value: string): Record<string, unknown> | null {
  try {
    return JSON.parse(value) as Record<string, unknown>
  } catch {
    return null
  }
}

export function checkClaudeCli(): PreflightResult['claude'] {
  const result = spawnSync(claudeCliPath(), ['auth', 'status'], {
    encoding: 'utf-8',
    timeout: AUTH_STATUS_TIMEOUT_MS,
  })

  if (result.error) {
    return {
      installed: false,
      authenticated: false,
      authMethod: null,
      apiProvider: null,
      error: result.error.message,
    }
  }

  const stdout = typeof result.stdout === 'string' ? result.stdout.trim() : ''
  const stderr = typeof result.stderr === 'string' ? result.stderr.trim() : ''
  const data = parseAuthStatus(stdout)
  const authenticated = result.status === 0 && data?.loggedIn === true
  const authMethod = typeof data?.authMethod === 'string' ? data.authMethod : null
  const apiProvider = typeof data?.apiProvider === 'string' ? data.apiProvider : null

  return {
    installed: true,
    authenticated,
    authMethod,
    apiProvider,
    error: authenticated ? null : stderr || 'Claude CLI is not logged in',
  }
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

  // approved/<senderId> is a transient notification file that the Discord
  // plugin deletes within seconds of pairing. The durable signal is allowFrom.
  return { ok: true, senderId }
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
    claude: checkClaudeCli(),
    token: checkToken(),
    chatId: checkChatId(),
    dmPolicy: checkDmPolicy(),
  }
}
