import { spawnSync } from 'child_process'
import type { WizardFormData } from './types'
import { buildClaudeInvocation, resolveCliPath, shellQuote } from './cli'
import { buildInstantSchedule, describeInstantInterval } from './schedule'

export const CRON_MARKER = '# bot-build:instant'

export interface InstallCronDeps {
  cliPath?: string
  schedule?: string
  readCrontab?: () => string
  writeCrontab?: (content: string) => void
}

export function buildCronLine(
  rootDir: string,
  formData: WizardFormData,
  deps?: Pick<InstallCronDeps, 'cliPath' | 'schedule'>,
): string | null {
  const instantTask = formData.tasks.instant.trim()
  if (!instantTask) return null

  const cliPath = deps?.cliPath ?? resolveCliPath()
  const schedule = deps?.schedule ?? buildInstantSchedule(formData.tasks.instantIntervalMinutes)

  // cron has a minimal PATH, so run through a login shell that loads the user's
  // profile/PATH; shellQuote wraps the inner invocation as one safe argument.
  const invocation = buildClaudeInvocation(rootDir, cliPath, instantTask)
  return `${schedule} /bin/zsh -lc ${shellQuote(invocation)} ${CRON_MARKER}`
}

export function installCron(
  rootDir: string,
  formData: WizardFormData,
  deps?: InstallCronDeps,
): { logs: string[]; files: string[] } {
  const instantTask = formData.tasks.instant.trim()

  if (!instantTask) {
    return { logs: ['즉시 알림 업무 없음 - cron 건너뜀'], files: [] }
  }

  const cliPath = deps?.cliPath ?? resolveCliPath()
  const schedule = deps?.schedule ?? buildInstantSchedule(formData.tasks.instantIntervalMinutes)

  const readCrontab =
    deps?.readCrontab ??
    (() => {
      const r = spawnSync('crontab', ['-l'], { encoding: 'utf-8' })
      return r.status === 0 ? r.stdout : ''
    })

  const writeCrontab =
    deps?.writeCrontab ??
    ((content: string) => {
      spawnSync('crontab', ['-'], { input: content, encoding: 'utf-8' })
    })

  const newLine = buildCronLine(rootDir, formData, { cliPath, schedule })!

  const current = readCrontab()
  const lines = current.split('\n').filter((line) => !line.includes(CRON_MARKER))
  lines.push(newLine)

  const joined = lines.join('\n')
  const content = joined.endsWith('\n') ? joined : `${joined}\n`

  writeCrontab(content)

  const interval = deps?.schedule ? schedule : describeInstantInterval(formData.tasks.instantIntervalMinutes)
  return { logs: [`cron 즉시 알림 폴링 등록 (${interval}): ${schedule}`], files: [] }
}
