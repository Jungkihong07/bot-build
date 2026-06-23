import { mkdtempSync, readFileSync, rmSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderLaunchdAgents, installLaunchdAgents } from '../../lib/launchd'
import { defaultWizardFormData } from '../../lib/types'

let tempHomeDir: string | null = null
let tempRootDir: string | null = null

afterEach(() => {
  if (tempHomeDir) rmSync(tempHomeDir, { recursive: true, force: true })
  if (tempRootDir) rmSync(tempRootDir, { recursive: true, force: true })
  tempHomeDir = null
  tempRootDir = null
})

describe('installLaunchdAgents', () => {
  it('installs 2 plists when both daily and weekly tasks are set', () => {
    tempHomeDir = mkdtempSync(join(tmpdir(), 'launchd-home-'))
    tempRootDir = mkdtempSync(join(tmpdir(), 'launchd-root-'))

    const load = vi.fn()
    const formData = {
      ...defaultWizardFormData,
      tasks: {
        daily: '콘텐츠 캘린더와 오늘 발행 대기 항목 확인',
        weekly: '뉴스레터 초안 생성',
        instant: '',
      },
    }

    const result = installLaunchdAgents(tempRootDir, formData, {
      homeDir: tempHomeDir,
      cliPath: 'claude',
      load,
    })

    // load called twice
    expect(load).toHaveBeenCalledTimes(2)

    const agentsDir = join(tempHomeDir, 'Library', 'LaunchAgents')
    const dailyPath = join(agentsDir, 'com.marketing-os.daily-briefing.plist')
    const weeklyPath = join(agentsDir, 'com.marketing-os.weekly-report.plist')

    // load called with abs paths
    expect(load).toHaveBeenCalledWith(dailyPath)
    expect(load).toHaveBeenCalledWith(weeklyPath)

    // files exist on disk
    const dailyContent = readFileSync(dailyPath, 'utf-8')
    const weeklyContent = readFileSync(weeklyPath, 'utf-8')

    // daily plist content
    expect(dailyContent).toContain('claude')
    expect(dailyContent).toContain('-p')
    expect(dailyContent).toContain('콘텐츠 캘린더와 오늘 발행 대기 항목 확인')
    expect(dailyContent).toContain(tempRootDir)
    expect(dailyContent).toContain('<key>Hour</key>')
    expect(dailyContent).toContain('<integer>7</integer>')
    expect(dailyContent).toContain('<key>Minute</key>')
    expect(dailyContent).toContain('<integer>0</integer>')
    // daily does NOT have Weekday key
    expect(dailyContent).not.toContain('<key>Weekday</key>')

    // weekly plist content
    expect(weeklyContent).toContain('claude')
    expect(weeklyContent).toContain('-p')
    expect(weeklyContent).toContain('뉴스레터 초안 생성')
    expect(weeklyContent).toContain(tempRootDir)
    expect(weeklyContent).toContain('<key>Weekday</key>')
    expect(weeklyContent).toContain('<integer>1</integer>')
    expect(weeklyContent).toContain('<key>Hour</key>')
    expect(weeklyContent).toContain('<integer>7</integer>')

    // logs mention both
    expect(result.logs.some((l) => l.includes('데일리 브리핑'))).toBe(true)
    expect(result.logs.some((l) => l.includes('위클리 리포트'))).toBe(true)

    // returned files use ~/Library/LaunchAgents/ display paths
    expect(result.files).toContain('~/Library/LaunchAgents/com.marketing-os.daily-briefing.plist')
    expect(result.files).toContain('~/Library/LaunchAgents/com.marketing-os.weekly-report.plist')
  })

  it('installs only 1 plist when only daily task is set', () => {
    tempHomeDir = mkdtempSync(join(tmpdir(), 'launchd-home-'))
    tempRootDir = mkdtempSync(join(tmpdir(), 'launchd-root-'))

    const load = vi.fn()
    const formData = {
      ...defaultWizardFormData,
      tasks: {
        daily: '트렌드 수집 및 요약',
        weekly: '',
        instant: '',
      },
    }

    const result = installLaunchdAgents(tempRootDir, formData, {
      homeDir: tempHomeDir,
      cliPath: 'claude',
      load,
    })

    expect(load).toHaveBeenCalledTimes(1)

    const agentsDir = join(tempHomeDir, 'Library', 'LaunchAgents')
    const dailyPath = join(agentsDir, 'com.marketing-os.daily-briefing.plist')

    expect(load).toHaveBeenCalledWith(dailyPath)
    expect(readFileSync(dailyPath, 'utf-8')).toContain('트렌드 수집 및 요약')

    expect(result.files).toEqual(['~/Library/LaunchAgents/com.marketing-os.daily-briefing.plist'])
    expect(result.logs).toHaveLength(1)
    expect(result.logs[0]).toContain('데일리 브리핑')
  })

  it('returns skip log and calls no deps when neither daily nor weekly is set', () => {
    tempHomeDir = mkdtempSync(join(tmpdir(), 'launchd-home-'))
    tempRootDir = mkdtempSync(join(tmpdir(), 'launchd-root-'))

    const load = vi.fn()
    const ensureDir = vi.fn()
    const writeFile = vi.fn()

    const formData = {
      ...defaultWizardFormData,
      tasks: {
        daily: '',
        weekly: '',
        instant: '중요 메일 알림',
      },
    }

    const result = installLaunchdAgents(tempRootDir, formData, {
      homeDir: tempHomeDir,
      cliPath: 'claude',
      load,
      ensureDir,
      writeFile,
    })

    expect(result.logs).toEqual(['등록할 매일/매주 업무 없음 - launchd 건너뜀'])
    expect(result.files).toEqual([])
    expect(load).not.toHaveBeenCalled()
    expect(ensureDir).not.toHaveBeenCalled()
    expect(writeFile).not.toHaveBeenCalled()
  })
})

describe('renderLaunchdAgents', () => {
  it('returns only daily spec when weekly is empty', () => {
    const formData = {
      ...defaultWizardFormData,
      tasks: { daily: '일간 요약', weekly: '', instant: '' },
    }
    const specs = renderLaunchdAgents('/project', formData)
    expect(specs).toHaveLength(1)
    expect(specs[0].label).toBe('com.marketing-os.daily-briefing')
    expect(specs[0].fileName).toBe('com.marketing-os.daily-briefing.plist')
    expect(specs[0].content).toContain('일간 요약')
  })

  it('honors custom dailyTime / weeklyDay / weeklyTime over the defaults', () => {
    const formData = {
      ...defaultWizardFormData,
      tasks: {
        daily: '일간 요약',
        weekly: '주간 요약',
        instant: '',
        dailyTime: '09:30',
        weeklyDay: 5, // Friday
        weeklyTime: '18:15',
      },
    }
    const specs = renderLaunchdAgents('/project', formData)

    const daily = specs.find((s) => s.label === 'com.marketing-os.daily-briefing')!
    expect(daily.content).toContain('<key>Hour</key>\n\t\t<integer>9</integer>')
    expect(daily.content).toContain('<key>Minute</key>\n\t\t<integer>30</integer>')
    expect(daily.content).not.toContain('<key>Weekday</key>')

    const weekly = specs.find((s) => s.label === 'com.marketing-os.weekly-report')!
    expect(weekly.content).toContain('<key>Weekday</key>\n\t\t<integer>5</integer>')
    expect(weekly.content).toContain('<key>Hour</key>\n\t\t<integer>18</integer>')
    expect(weekly.content).toContain('<key>Minute</key>\n\t\t<integer>15</integer>')
  })

  it('falls back to defaults when schedule fields are malformed', () => {
    const formData = {
      ...defaultWizardFormData,
      tasks: { daily: '일간', weekly: '', instant: '', dailyTime: 'bad' },
    }
    const specs = renderLaunchdAgents('/project', formData)
    expect(specs[0].content).toContain('<key>Hour</key>\n\t\t<integer>7</integer>')
    expect(specs[0].content).toContain('<key>Minute</key>\n\t\t<integer>0</integer>')
  })

  it('XML-escapes special characters in task text', () => {
    const formData = {
      ...defaultWizardFormData,
      tasks: { daily: 'a & b < c > d "e"', weekly: '', instant: '' },
    }
    const specs = renderLaunchdAgents('/project', formData)
    expect(specs[0].content).toContain('a &amp; b &lt; c &gt; d &quot;e&quot;')
  })

  it('wraps the command in a login shell so launchd resolves PATH', () => {
    const formData = {
      ...defaultWizardFormData,
      tasks: { daily: '일간 요약', weekly: '', instant: '' },
    }
    const specs = renderLaunchdAgents('/project', formData)
    expect(specs[0].content).toContain('<string>/bin/zsh</string>')
    expect(specs[0].content).toContain('<string>-lc</string>')
    // the bare program name must NOT be the first ProgramArguments entry
    expect(specs[0].content).not.toContain('<string>claude</string>\n\t\t<string>-p</string>')
  })
})
