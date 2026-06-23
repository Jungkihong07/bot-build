import { mkdirSync, writeFileSync } from 'fs'
import { homedir } from 'os'
import { dirname, join } from 'path'
import type { WizardFormData } from './types'
import {
  parseHHMM,
  normalizeWeekday,
  formatTime,
  describeInstantInterval,
  WEEKDAY_LABELS,
} from './schedule'

export interface InstallOperationsDeps {
  homeDir?: string
  ensureDir?: (absDir: string) => void
  writeFile?: (absPath: string, content: string) => void
}

function list(items: string[]): string {
  return items.length ? items.join(', ') : '없음'
}

// Human-readable schedule rows for tasks that are actually registered.
function scheduleRows(formData: WizardFormData): string {
  const rows: string[] = []
  if (formData.tasks.daily) {
    const { hour, minute } = parseHHMM(formData.tasks.dailyTime, { hour: 7, minute: 0 })
    rows.push(`| 매일 | 매일 ${formatTime(hour, minute)} | launchd |`)
  }
  if (formData.tasks.weekly) {
    const { hour, minute } = parseHHMM(formData.tasks.weeklyTime, { hour: 7, minute: 0 })
    const day = WEEKDAY_LABELS[normalizeWeekday(formData.tasks.weeklyDay)]
    rows.push(`| 매주 | 매주 ${day} ${formatTime(hour, minute)} | launchd |`)
  }
  if (formData.tasks.instant) {
    rows.push(`| 즉시 알림 | ${describeInstantInterval(formData.tasks.instantIntervalMinutes)} 폴링 | cron |`)
  }
  return rows.length ? rows.join('\n') : '| - | 등록된 자동 스케줄 없음 | - |'
}

// Pure: builds the operations manual markdown.
export function renderOperationsDoc(formData: WizardFormData, date?: string): string {
  const d = date ?? new Date().toISOString().slice(0, 10)

  return `# 봇 운영 매뉴얼 (${d})

## 운영 명령

| 발화 | 동작 |
|---|---|
| 오늘 브리핑해줘 | ${formData.tasks.daily || '매일 업무 브리핑'} |
| 지난주 정리해줘 | ${formData.tasks.weekly || '주간 업무 요약'} |
| 지금 급한 것 있어? | ${formData.tasks.instant || '즉시 알림 조건 확인'} |

## 자동 스케줄

| 구분 | 실행 시점 | 등록 방식 |
|---|---|---|
${scheduleRows(formData)}

## 권한 경계

- 자동 OK: ${list(formData.permissions.allow)}
- 승인 필요: ${list(formData.permissions.approvalRequired)}
- 금지: ${list(formData.permissions.deny)}

## 페르소나

- 시그니처: ${formData.persona.signature || '(없음)'}
- 톤: ${formData.persona.tone}
- 언어: ${formData.persona.language}
- 최대 줄수: ${formData.persona.maxLines}

## 점검

- Discord Channels 세션 실행 확인
- access 정책 allowlist 확인
- launchd·cron 등록 확인
- 봇 무응답 시 channels 세션 재시작
`
}

// Writes it to ~/.claude/channels/discord/OPERATIONS.md. Returns DETAIL logs (no '[n/9]' numbers)
// and the display file path '~/.claude/channels/discord/OPERATIONS.md'.
export function installOperationsDoc(
  formData: WizardFormData,
  deps?: InstallOperationsDeps,
): { logs: string[]; files: string[] } {
  const home = deps?.homeDir ?? homedir()
  const ensureDir = deps?.ensureDir ?? ((d: string) => mkdirSync(d, { recursive: true }))
  const writeFile = deps?.writeFile ?? ((p: string, c: string) => writeFileSync(p, c, 'utf-8'))

  const absPath = join(home, '.claude', 'channels', 'discord', 'OPERATIONS.md')
  ensureDir(dirname(absPath))
  writeFile(absPath, renderOperationsDoc(formData))

  return {
    logs: ['OPERATIONS.md 설치: ~/.claude/channels/discord/OPERATIONS.md'],
    files: ['~/.claude/channels/discord/OPERATIONS.md'],
  }
}
