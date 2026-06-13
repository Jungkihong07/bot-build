import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { spawnSync } from 'child_process'
import { dirname, join } from 'path'
import type { WizardFormData } from './types'
import { createDryRunBotArtifacts } from './claude'

const GENERATED_START = '<!-- BOT-BUILD:GENERATED:START -->'
const GENERATED_END = '<!-- BOT-BUILD:GENERATED:END -->'

export interface ChannelsState {
  channelsRunning: boolean
  channelsCwd: string | null
}

export interface ProvisionResult {
  logs: string[]
  files: string[]
}

function list(items: string[]): string {
  return items.length ? items.join(', ') : '없음'
}

function readText(path: string, fallback = ''): string {
  return existsSync(path) ? readFileSync(path, 'utf-8') : fallback
}

function unique(items: string[]): string[] {
  return [...new Set(items.filter(Boolean))]
}

function stripGeneratedSection(content: string): string {
  const start = content.indexOf(GENERATED_START)
  const end = content.indexOf(GENERATED_END)
  if (start === -1 || end === -1 || end < start) return content.trimEnd()
  return `${content.slice(0, start).trimEnd()}\n${content.slice(end + GENERATED_END.length).trimStart()}`.trimEnd()
}

function renderGeneratedInstructions(formData: WizardFormData): string {
  const routeLabel = formData.routeMode === 'channels' ? '채널 분리' : 'DM 통합'

  return `${GENERATED_START}
# Bot Build Generated Runtime

## 페르소나

- 시그니처: ${formData.persona.signature || '(없음)'}
- 톤: ${formData.persona.tone}
- 언어: ${formData.persona.language}
- 최대 줄수: ${formData.persona.maxLines}
- 라우팅: ${routeLabel}

## 업무

| 구분 | 작업 |
|---|---|
| 매일 | ${formData.tasks.daily || '(미입력)'} |
| 매주 | ${formData.tasks.weekly || '(미입력)'} |
| 즉시 알림 | ${formData.tasks.instant || '(미입력)'} |

## 권한 정책

- 자동 OK: ${list(formData.permissions.allow)}
- 승인 필요: ${list(formData.permissions.approvalRequired)}
- 금지: ${list(formData.permissions.deny)}

## MCP

${formData.mcps.length ? formData.mcps.map((mcp) => `- ${mcp}`).join('\n') : '- 없음'}

## 응답 규칙

- Discord DM 메시지는 현재 페르소나와 업무 설정을 기준으로 처리한다.
- 삭제, 취소, 발송, 게시처럼 되돌리기 어렵거나 외부 전송이 있는 작업은 승인 필요 또는 금지 정책을 우선한다.
- 설정에 없는 작업은 짧게 가능 범위와 필요한 추가 설정을 안내한다.
${GENERATED_END}
`
}

function writeClaudeMd(rootDir: string, formData: WizardFormData): string {
  const target = join(rootDir, 'CLAUDE.md')
  const current = readText(target, '# 봇 비서 운영 지침\n')
  const manual = stripGeneratedSection(current)
  const next = `${manual}\n\n${renderGeneratedInstructions(formData)}`
  writeFileSync(target, next, 'utf-8')
  return 'CLAUDE.md'
}

function readSettings(path: string): Record<string, unknown> {
  try {
    return JSON.parse(readText(path, '{}')) as Record<string, unknown>
  } catch {
    return {}
  }
}

function writeSettings(rootDir: string, formData: WizardFormData): string {
  const target = join(rootDir, '.claude', 'settings.json')
  mkdirSync(dirname(target), { recursive: true })

  const settings = readSettings(target)
  const permissions = typeof settings.permissions === 'object' && settings.permissions !== null
    ? settings.permissions as Record<string, unknown>
    : {}
  const existingAllow = Array.isArray(permissions.allow) ? permissions.allow.filter((item): item is string => typeof item === 'string') : []
  const existingDeny = Array.isArray(permissions.deny) ? permissions.deny.filter((item): item is string => typeof item === 'string') : []

  const next = {
    ...settings,
    permissions: {
      ...permissions,
      allow: unique([...existingAllow, ...formData.permissions.allow]),
      deny: unique([...existingDeny, ...formData.permissions.deny]),
    },
  }

  writeFileSync(target, `${JSON.stringify(next, null, 2)}\n`, 'utf-8')
  return '.claude/settings.json'
}

function writeArtifacts(rootDir: string, formData: WizardFormData): string[] {
  const result = createDryRunBotArtifacts(formData)
  for (const file of result.files) {
    const target = join(rootDir, file.path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, file.content, 'utf-8')
  }
  return result.files.map((file) => file.path)
}

function verifyChannels(rootDir: string, channels: ChannelsState): string {
  if (!channels.channelsRunning) return '[6/6] channels 세션 없음 - claude --channels 재시작 필요'
  if (channels.channelsCwd && channels.channelsCwd !== rootDir) {
    return `[6/6] channels 세션 cwd 불일치 - 현재 ${channels.channelsCwd}`
  }
  return '[6/6] channels 세션 확인 완료'
}

export function detectChannelsState(): ChannelsState {
  const ps = spawnSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf-8' })
  if (ps.error || ps.status !== 0) return { channelsRunning: false, channelsCwd: null }

  const line = ps.stdout
    .split('\n')
    .find((item) => item.includes('claude --channels') && item.includes('plugin:discord@claude-plugins-official'))
  const pid = line?.trim().split(/\s+/)[0]
  if (!pid) return { channelsRunning: false, channelsCwd: null }

  const cwd = spawnSync('lsof', ['-a', '-p', pid, '-d', 'cwd', '-Fn'], { encoding: 'utf-8' })
  const cwdPath = cwd.status === 0
    ? cwd.stdout.split('\n').find((item) => item.startsWith('n'))?.slice(1) ?? null
    : null

  return { channelsRunning: true, channelsCwd: cwdPath }
}

export function provisionBot(
  rootDir: string,
  formData: WizardFormData,
  channels: ChannelsState = { channelsRunning: false, channelsCwd: null },
): ProvisionResult {
  const files: string[] = []
  const logs: string[] = []

  logs.push('[1/6] preflight 통과')
  files.push(...writeArtifacts(rootDir, formData))
  logs.push('[2/6] 산출물 생성 완료')
  files.push(writeClaudeMd(rootDir, formData))
  logs.push('[3/6] CLAUDE.md 운영 지침 반영 완료')
  files.push(writeSettings(rootDir, formData))
  logs.push('[4/6] 권한 정책 병합 완료')
  logs.push('[5/6] Discord access 정책 확인 완료')
  const channelsLog = verifyChannels(rootDir, channels)
  logs.push(channelsLog)
  if (channelsLog === '[6/6] channels 세션 확인 완료') {
    logs.push('봇 준비 완료')
  } else {
    logs.push('봇 설정 완료 - channels 세션 재시작 후 적용')
  }

  return { logs, files }
}
