import { describe, expect, it, vi } from 'vitest'
import { inspectActivation } from '../../lib/activationStatus'

describe('inspectActivation', () => {
  it('reports each automation as live when all signals are present', () => {
    const status = inspectActivation({
      homeDir: '/fake/home',
      detectChannels: () => true,
      listLaunchd: () => '-\t0\tcom.apple.something\n1234\t0\tcom.marketing-os.daily-briefing\n-\t0\tcom.marketing-os.weekly-report\n',
      readCrontab: () => "0 * * * * cd '/proj' && claude -p 'x' # bot-build:instant\n",
      fileExists: () => true,
    })

    expect(status.channelsRunning).toBe(true)
    expect(status.launchdLabels).toEqual([
      'com.marketing-os.daily-briefing',
      'com.marketing-os.weekly-report',
    ])
    expect(status.cronInstalled).toBe(true)
    expect(status.operationsExists).toBe(true)
  })

  it('reports automation as inactive when signals are absent', () => {
    const fileExists = vi.fn(() => false)
    const status = inspectActivation({
      homeDir: '/fake/home',
      detectChannels: () => false,
      listLaunchd: () => '-\t0\tcom.apple.something\n',
      readCrontab: () => '0 9 * * * other-job\n',
      fileExists,
    })

    expect(status.channelsRunning).toBe(false)
    expect(status.launchdLabels).toEqual([])
    expect(status.cronInstalled).toBe(false)
    expect(status.operationsExists).toBe(false)
    expect(fileExists).toHaveBeenCalledWith('/fake/home/.claude/channels/discord/OPERATIONS.md')
  })
})
