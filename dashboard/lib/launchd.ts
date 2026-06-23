import { mkdirSync, writeFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import { spawnSync } from 'child_process'
import type { WizardFormData } from './types'
import { buildClaudeInvocation, resolveCliPath } from './cli'
import { parseHHMM, normalizeWeekday, WEEKDAY_LABELS, formatTime } from './schedule'

// Resolve the StartCalendarInterval dict for each scheduled task from the
// wizard's schedule fields, falling back to the historical defaults.
function dailyInterval(formData: WizardFormData): Record<string, number> {
  const { hour, minute } = parseHHMM(formData.tasks.dailyTime, { hour: 7, minute: 0 })
  return { Hour: hour, Minute: minute }
}

function weeklyInterval(formData: WizardFormData): Record<string, number> {
  const { hour, minute } = parseHHMM(formData.tasks.weeklyTime, { hour: 7, minute: 0 })
  return { Weekday: normalizeWeekday(formData.tasks.weeklyDay), Hour: hour, Minute: minute }
}

export interface LaunchdAgentSpec {
  label: string
  fileName: string
  content: string
}

export interface InstallLaunchdDeps {
  homeDir?: string
  cliPath?: string
  ensureDir?: (absDir: string) => void
  writeFile?: (absPath: string, content: string) => void
  load?: (absPlistPath: string) => void
}

function xmlEscape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function buildPlist(
  label: string,
  cliPath: string,
  taskText: string,
  rootDir: string,
  interval: Record<string, number>,
): string {
  // launchd runs with a minimal PATH, so wrap the command in a login shell
  // (`/bin/zsh -lc`) which loads the user's profile/PATH (Homebrew, ~/.local/node).
  const invocation = xmlEscape(buildClaudeInvocation(rootDir, cliPath, taskText))
  const escapedRoot = xmlEscape(rootDir)

  const intervalKeys = Object.entries(interval)
    .map(([k, v]) => `\t\t<key>${k}</key>\n\t\t<integer>${v}</integer>`)
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>Label</key>
\t<string>${label}</string>
\t<key>ProgramArguments</key>
\t<array>
\t\t<string>/bin/zsh</string>
\t\t<string>-lc</string>
\t\t<string>${invocation}</string>
\t</array>
\t<key>WorkingDirectory</key>
\t<string>${escapedRoot}</string>
\t<key>StartCalendarInterval</key>
\t<dict>
${intervalKeys}
\t</dict>
\t<key>StandardOutPath</key>
\t<string>/tmp/${label}.log</string>
\t<key>StandardErrorPath</key>
\t<string>/tmp/${label}.err</string>
</dict>
</plist>
`
}

export function renderLaunchdAgents(rootDir: string, formData: WizardFormData): LaunchdAgentSpec[] {
  const cliPath = resolveCliPath()
  const specs: LaunchdAgentSpec[] = []

  if (formData.tasks.daily) {
    const label = 'com.marketing-os.daily-briefing'
    specs.push({
      label,
      fileName: `${label}.plist`,
      content: buildPlist(label, cliPath, formData.tasks.daily, rootDir, dailyInterval(formData)),
    })
  }

  if (formData.tasks.weekly) {
    const label = 'com.marketing-os.weekly-report'
    specs.push({
      label,
      fileName: `${label}.plist`,
      content: buildPlist(label, cliPath, formData.tasks.weekly, rootDir, weeklyInterval(formData)),
    })
  }

  return specs
}

export function installLaunchdAgents(
  rootDir: string,
  formData: WizardFormData,
  deps?: InstallLaunchdDeps,
): { logs: string[]; files: string[] } {
  if (!formData.tasks.daily && !formData.tasks.weekly) {
    return { logs: ['등록할 매일/매주 업무 없음 - launchd 건너뜀'], files: [] }
  }

  const resolvedHomeDir = deps?.homeDir ?? homedir()
  const cliPath = deps?.cliPath ?? resolveCliPath()
  const ensureDir = deps?.ensureDir ?? ((d: string) => mkdirSync(d, { recursive: true }))
  const writeFile = deps?.writeFile ?? ((p: string, c: string) => writeFileSync(p, c, 'utf-8'))
  const load = deps?.load ?? ((p: string) => { spawnSync('launchctl', ['load', '-w', p]) })

  const agentsDir = join(resolvedHomeDir, 'Library', 'LaunchAgents')
  ensureDir(agentsDir)

  // Build specs here so we can use the resolved cliPath from deps
  const specs: Array<{ label: string; fileName: string; content: string; friendlyName: string; when: string }> = []

  if (formData.tasks.daily) {
    const label = 'com.marketing-os.daily-briefing'
    const { Hour, Minute } = dailyInterval(formData)
    specs.push({
      label,
      fileName: `${label}.plist`,
      content: buildPlist(label, cliPath, formData.tasks.daily, rootDir, { Hour, Minute }),
      friendlyName: '데일리 브리핑',
      when: `매일 ${formatTime(Hour, Minute)}`,
    })
  }

  if (formData.tasks.weekly) {
    const label = 'com.marketing-os.weekly-report'
    const { Weekday, Hour, Minute } = weeklyInterval(formData)
    specs.push({
      label,
      fileName: `${label}.plist`,
      content: buildPlist(label, cliPath, formData.tasks.weekly, rootDir, { Weekday, Hour, Minute }),
      friendlyName: '위클리 리포트',
      when: `매주 ${WEEKDAY_LABELS[Weekday]} ${formatTime(Hour, Minute)}`,
    })
  }

  const logs: string[] = []
  const files: string[] = []

  for (const spec of specs) {
    const absPath = join(agentsDir, spec.fileName)
    const displayPath = `~/Library/LaunchAgents/${spec.fileName}`
    writeFile(absPath, spec.content)
    load(absPath)
    logs.push(`${spec.friendlyName} launchd 설치+load 완료 (${spec.when}): ${displayPath}`)
    files.push(displayPath)
  }

  return { logs, files }
}
