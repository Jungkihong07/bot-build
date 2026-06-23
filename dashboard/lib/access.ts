import { existsSync, readFileSync, writeFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import type { WizardFormData } from './types'

export interface InstallAccessDeps {
  homeDir?: string
  readFile?: (absPath: string) => string | null
  writeFile?: (absPath: string, content: string) => void
  now?: () => Date
}

function formatTimestamp(d: Date): string {
  const pad2 = (n: number) => String(n).padStart(2, '0')
  const year = d.getFullYear()
  const month = pad2(d.getMonth() + 1)
  const day = pad2(d.getDate())
  const hours = pad2(d.getHours())
  const minutes = pad2(d.getMinutes())
  const seconds = pad2(d.getSeconds())
  return `${year}${month}${day}-${hours}${minutes}${seconds}`
}

export function installAccessPolicy(
  formData: WizardFormData,
  channelIds: string[],
  deps?: InstallAccessDeps,
): { logs: string[]; files: string[] } {
  const homeDir = deps?.homeDir ?? homedir()
  const now = deps?.now ?? (() => new Date())
  const readFile = deps?.readFile ?? ((p) => existsSync(p) ? readFileSync(p, 'utf-8') : null)
  const writeFile = deps?.writeFile ?? ((p, c) => writeFileSync(p, c, 'utf-8'))

  const absPath = join(homeDir, '.claude', 'channels', 'discord', 'access.json')
  const displayPath = '~/.claude/channels/discord/access.json'

  const raw = readFile(absPath)

  if (raw === null) {
    return { logs: ['access.json 없음 - 채널 정책 건너뜀'], files: [] }
  }

  let data: Record<string, unknown>
  try {
    data = JSON.parse(raw) as Record<string, unknown>
  } catch {
    return { logs: ['access.json 파싱 실패 - 채널 정책 건너뜀'], files: [] }
  }

  if (formData.routeMode !== 'channels' || channelIds.length === 0) {
    return { logs: ['추가 채널 없음 - access 정책 유지'], files: [] }
  }

  if (typeof data.groups !== 'object' || data.groups === null || Array.isArray(data.groups)) {
    data.groups = {}
  }
  const groups = data.groups as Record<string, unknown>

  let addedCount = 0
  for (const id of channelIds) {
    if (!(id in groups)) {
      groups[id] = { requireMention: true, allowFrom: [] }
      addedCount++
    }
  }

  if (addedCount === 0) {
    return { logs: ['access 채널 정책 변경 없음 (이미 등록됨)'], files: [] }
  }

  const timestamp = formatTimestamp(now())
  writeFile(`${absPath}.bak.${timestamp}`, raw)
  writeFile(absPath, `${JSON.stringify(data, null, 2)}\n`)

  return {
    logs: [`access.json 채널 ${addedCount}개 추가 (백업 생성)`],
    files: [displayPath],
  }
}
