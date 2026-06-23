import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { spawn, spawnSync } from 'child_process'
import { dirname, join } from 'path'
import type { WizardFormData } from './types'
import { createDryRunBotArtifacts } from './claude'
import { unique } from './array'
import { toToolPatterns } from './mcpPermissions'
import { installLaunchdAgents, type InstallLaunchdDeps } from './launchd'
import { installCron, type InstallCronDeps } from './cron'
import { installOperationsDoc, type InstallOperationsDeps } from './operations'
import { installAccessPolicy, type InstallAccessDeps } from './access'
import type { McpConnectionStatus } from './mcpStatus'
import {
  parseHHMM,
  normalizeWeekday,
  formatTime,
  describeInstantInterval,
  WEEKDAY_LABELS,
} from './schedule'

export interface VerifyDeps {
  inspectMcp?: (ids: string[]) => McpConnectionStatus[]
}

export interface ActivationDeps {
  channelIds?: string[]
  operations?: InstallOperationsDeps
  launchd?: InstallLaunchdDeps
  cron?: InstallCronDeps
  access?: InstallAccessDeps
}

const GENERATED_START = '<!-- BOT-BUILD:GENERATED:START -->'
const GENERATED_END = '<!-- BOT-BUILD:GENERATED:END -->'

export interface ChannelsState {
  channelsRunning: boolean
  channelsCwd: string | null
  pid: number | null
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

function stripGeneratedSection(content: string): string {
  const start = content.indexOf(GENERATED_START)
  const end = content.indexOf(GENERATED_END)
  if (start === -1 || end === -1 || end < start) return content.trimEnd()
  return `${content.slice(0, start).trimEnd()}\n${content.slice(end + GENERATED_END.length).trimStart()}`.trimEnd()
}

function dailyWhen(formData: WizardFormData): string {
  const { hour, minute } = parseHHMM(formData.tasks.dailyTime, { hour: 7, minute: 0 })
  return `매일 ${formatTime(hour, minute)}`
}

function weeklyWhen(formData: WizardFormData): string {
  const { hour, minute } = parseHHMM(formData.tasks.weeklyTime, { hour: 7, minute: 0 })
  return `매주 ${WEEKDAY_LABELS[normalizeWeekday(formData.tasks.weeklyDay)]} ${formatTime(hour, minute)}`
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

| 구분 | 일정 | 작업 |
|---|---|---|
| 매일 | ${formData.tasks.daily ? dailyWhen(formData) : '-'} | ${formData.tasks.daily || '(미입력)'} |
| 매주 | ${formData.tasks.weekly ? weeklyWhen(formData) : '-'} | ${formData.tasks.weekly || '(미입력)'} |
| 즉시 알림 | ${formData.tasks.instant ? describeInstantInterval(formData.tasks.instantIntervalMinutes) + ' 폴링' : '-'} | ${formData.tasks.instant || '(미입력)'} |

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
  const existingAsk = Array.isArray(permissions.ask) ? permissions.ask.filter((item): item is string => typeof item === 'string') : []

  // Filter the merged result (existing + new) so only real tool matchers reach
  // settings.json. This also cleans out invalid prose labels written by earlier runs.
  const next = {
    ...settings,
    permissions: {
      ...permissions,
      allow: toToolPatterns(unique([...existingAllow, ...formData.permissions.allow])),
      deny: toToolPatterns(unique([...existingDeny, ...formData.permissions.deny])),
      ask: toToolPatterns(unique([...existingAsk, ...formData.permissions.approvalRequired])),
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
  if (!channels.channelsRunning) return '[9/9] channels 세션 없음 - claude --channels 재시작 필요'
  if (channels.channelsCwd && channels.channelsCwd !== rootDir) {
    return `[9/9] channels 세션 cwd 불일치 - 현재 ${channels.channelsCwd}`
  }
  return '[9/9] channels 세션 확인 완료'
}

function runActivation(
  rootDir: string,
  formData: WizardFormData,
  activation: ActivationDeps,
): ProvisionResult {
  const logs: string[] = []
  const files: string[] = []

  const ops = installOperationsDoc(formData, activation.operations)
  logs.push('[5/9] OPERATIONS.md 설치 완료', ...ops.logs)
  files.push(...ops.files)

  const launchd = installLaunchdAgents(rootDir, formData, activation.launchd)
  logs.push('[6/9] launchd 스케줄 설치 완료', ...launchd.logs)
  files.push(...launchd.files)

  const cron = installCron(rootDir, formData, activation.cron)
  logs.push('[7/9] cron 즉시 알림 폴링 등록 완료', ...cron.logs)
  files.push(...cron.files)

  const access = installAccessPolicy(formData, activation.channelIds ?? formData.channelIds ?? [], activation.access)
  logs.push('[8/9] Discord access 채널 정책 반영 완료', ...access.logs)
  files.push(...access.files)

  return { logs, files }
}

export function detectChannelsState(): ChannelsState {
  const ps = spawnSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf-8' })
  if (ps.error || ps.status !== 0) return { channelsRunning: false, channelsCwd: null, pid: null }

  const line = ps.stdout
    .split('\n')
    .find((item) => item.includes('claude --channels') && item.includes('plugin:discord@claude-plugins-official'))
  const pid = line?.trim().split(/\s+/)[0]
  if (!pid) return { channelsRunning: false, channelsCwd: null, pid: null }

  const cwd = spawnSync('lsof', ['-a', '-p', pid, '-d', 'cwd', '-Fn'], { encoding: 'utf-8' })
  const cwdPath = cwd.status === 0
    ? cwd.stdout.split('\n').find((item) => item.startsWith('n'))?.slice(1) ?? null
    : null

  const pidNum = Number(pid)
  return { channelsRunning: true, channelsCwd: cwdPath, pid: Number.isInteger(pidNum) && pidNum > 0 ? pidNum : null }
}

export function restartChannelsSession(
  rootDir: string,
  channels: ChannelsState,
  deps: { kill?: (pid: number, signal: NodeJS.Signals) => void; spawnDetached?: (cwd: string) => void } = {},
): string[] {
  if (!channels.channelsRunning || channels.pid == null || !Number.isInteger(channels.pid)) {
    return ['channels 세션 재시작 건너뜀 - 실행 중 세션 없음']
  }

  const kill = deps.kill ?? ((pid, sig) => process.kill(pid, sig))
  const spawnDetached = deps.spawnDetached ?? ((cwd) => {
    // `claude --channels` is an interactive session that needs a TTY, so a
    // headless detached spawn dies immediately. Relaunch it inside a new
    // Terminal.app window (macOS) where it gets a real terminal and survives.
    const t = setTimeout(() => {
      const cli = process.env.CLAUDE_CLI_PATH ?? 'claude'
      const command = `cd '${cwd}' && ${cli} --channels plugin:discord@claude-plugins-official`
      const script = `tell application "Terminal" to do script ${JSON.stringify(command)}`
      const child = spawn('osascript', ['-e', script], {
        detached: true,
        stdio: 'ignore',
      })
      child.on('error', () => {})
      child.unref()
    }, 2000)
    t.unref()
  })

  try {
    kill(channels.pid, 'SIGTERM')
    spawnDetached(rootDir)
    return [`기존 channels 세션 종료 신호 전송 (pid ${channels.pid})`, `새 channels 세션 Terminal 창에서 2초 후 기동 - cwd ${rootDir}`]
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return [`channels 세션 재시작 실패: ${message}`]
  }
}

export function provisionBot(
  rootDir: string,
  formData: WizardFormData,
  channels: ChannelsState = { channelsRunning: false, channelsCwd: null, pid: null },
  activation?: ActivationDeps,
  verify?: VerifyDeps,
): ProvisionResult {
  const files: string[] = []
  const logs: string[] = []

  logs.push('[1/9] preflight 통과')
  files.push(...writeArtifacts(rootDir, formData))
  logs.push('[2/9] 산출물 생성 완료')
  files.push(writeClaudeMd(rootDir, formData))
  logs.push('[3/9] CLAUDE.md 운영 지침 반영 완료')
  files.push(writeSettings(rootDir, formData))
  logs.push('[4/9] 권한 정책 병합 완료')

  if (activation) {
    const result = runActivation(rootDir, formData, activation)
    logs.push(...result.logs)
    files.push(...result.files)
  } else {
    logs.push(
      '[5/9] OPERATIONS.md 설치 건너뜀 (활성화 비활성)',
      '[6/9] launchd 스케줄 건너뜀 (활성화 비활성)',
      '[7/9] cron 즉시 알림 폴링 건너뜀 (활성화 비활성)',
      '[8/9] Discord access 채널 정책 건너뜀 (활성화 비활성)',
    )
  }

  const channelsLog = verifyChannels(rootDir, channels)
  logs.push(channelsLog)
  if (channelsLog === '[9/9] channels 세션 확인 완료') {
    logs.push('봇 준비 완료')
  } else {
    logs.push('봇 설정 완료 - channels 세션 재시작 후 적용')
  }

  if (verify?.inspectMcp && formData.mcps.length > 0) {
    const mcpStatuses = verify.inspectMcp(formData.mcps)
    logs.push(`MCP 연결 상태: ${mcpStatuses.map((s) => `${s.id}=${s.state}`).join(', ')}`)
  }

  return { logs, files }
}
