import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildCronLine, installCron, CRON_MARKER } from '../../lib/cron'
import { defaultWizardFormData } from '../../lib/types'

describe('buildCronLine', () => {
  it('returns null when instant task is empty', () => {
    const formData = { ...defaultWizardFormData, tasks: { daily: '', weekly: '', instant: '' } }
    expect(buildCronLine('/home/user/project', formData)).toBeNull()
  })

  it('returns null when instant task is whitespace only', () => {
    const formData = { ...defaultWizardFormData, tasks: { daily: '', weekly: '', instant: '   ' } }
    expect(buildCronLine('/home/user/project', formData)).toBeNull()
  })

  it('returns a line containing schedule, rootDir, cliPath, instant text, and CRON_MARKER', () => {
    const formData = {
      ...defaultWizardFormData,
      tasks: { daily: '', weekly: '', instant: '중요 메일 즉시 알림' },
    }
    const line = buildCronLine('/home/user/project', formData, {
      cliPath: '/usr/local/bin/claude',
      schedule: '0 * * * *',
    })

    expect(line).not.toBeNull()
    expect(line).toContain('0 * * * *')
    expect(line).toContain('/home/user/project')
    expect(line).toContain('/usr/local/bin/claude')
    expect(line).toContain('중요 메일 즉시 알림')
    expect(line).toContain(CRON_MARKER)
  })

  it('uses default schedule and cliPath when deps not provided', () => {
    const formData = {
      ...defaultWizardFormData,
      tasks: { daily: '', weekly: '', instant: '알림 작업' },
    }
    const line = buildCronLine('/some/dir', formData)

    expect(line).toContain('0 * * * *')
    expect(line).toContain(CRON_MARKER)
  })

  it('derives the cron schedule from instantIntervalMinutes when no schedule dep is given', () => {
    const every15 = buildCronLine('/dir', {
      ...defaultWizardFormData,
      tasks: { daily: '', weekly: '', instant: '알림', instantIntervalMinutes: 15 },
    })
    expect(every15).toContain('*/15 * * * *')

    const every2h = buildCronLine('/dir', {
      ...defaultWizardFormData,
      tasks: { daily: '', weekly: '', instant: '알림', instantIntervalMinutes: 120 },
    })
    expect(every2h).toContain('0 */2 * * *')
  })

  it('lets an explicit schedule dep override instantIntervalMinutes', () => {
    const line = buildCronLine('/dir', {
      ...defaultWizardFormData,
      tasks: { daily: '', weekly: '', instant: '알림', instantIntervalMinutes: 15 },
    }, { schedule: '0 * * * *' })
    expect(line).toContain('0 * * * *')
    expect(line).not.toContain('*/15')
  })
})

describe('installCron', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('replaces existing bot-build:instant line and keeps unrelated lines, ends with single newline', () => {
    const existingCrontab = [
      '30 8 * * * echo "unrelated user job"',
      `0 * * * * cd '/old/path' && claude -p 'old task' ${CRON_MARKER}`,
      '',
    ].join('\n')

    const readCrontab = vi.fn(() => existingCrontab)
    const writeCrontab = vi.fn()

    const formData = {
      ...defaultWizardFormData,
      tasks: { daily: '', weekly: '', instant: '새 즉시 알림 작업' },
    }

    const result = installCron('/new/project', formData, {
      cliPath: 'claude',
      schedule: '0 * * * *',
      readCrontab,
      writeCrontab,
    })

    expect(writeCrontab).toHaveBeenCalledOnce()

    const written: string = writeCrontab.mock.calls[0][0]

    // keeps unrelated line
    expect(written).toContain('30 8 * * * echo "unrelated user job"')

    // exactly one CRON_MARKER occurrence
    const markerCount = written.split(CRON_MARKER).length - 1
    expect(markerCount).toBe(1)

    // ends with exactly one trailing newline
    expect(written.endsWith('\n')).toBe(true)
    expect(written.endsWith('\n\n')).toBe(false)

    expect(result.files).toEqual([])
    expect(result.logs[0]).toContain('cron 즉시 알림 폴링 등록')
  })

  it('does not call writeCrontab and returns skip log when instant task is empty', () => {
    const readCrontab = vi.fn(() => '')
    const writeCrontab = vi.fn()

    const formData = {
      ...defaultWizardFormData,
      tasks: { daily: '', weekly: '', instant: '' },
    }

    const result = installCron('/some/dir', formData, { readCrontab, writeCrontab })

    expect(writeCrontab).not.toHaveBeenCalled()
    expect(result.logs).toContain('즉시 알림 업무 없음 - cron 건너뜀')
    expect(result.files).toEqual([])
  })

  it('escapes single quotes in the instant task so the shell line stays valid', () => {
    const readCrontab = vi.fn(() => '')
    const writeCrontab = vi.fn()

    const formData = {
      ...defaultWizardFormData,
      tasks: { daily: '', weekly: '', instant: "팀장님's 즉시 알림" },
    }

    installCron('/project', formData, {
      cliPath: 'claude',
      schedule: '0 * * * *',
      readCrontab,
      writeCrontab,
    })

    expect(writeCrontab).toHaveBeenCalledOnce()
    const written: string = writeCrontab.mock.calls[0][0]

    // The apostrophe in "팀장님's" must be escaped as '\'' — no bare ' that would break the shell
    // Verify the written content contains the escape sequence
    expect(written).toContain("'\\''")

    // And does NOT contain an unescaped break (a lone ' followed by a space or end inside the -p argument)
    // The line should have the marker at the end confirming full parse
    expect(written).toContain(CRON_MARKER)
  })
})
