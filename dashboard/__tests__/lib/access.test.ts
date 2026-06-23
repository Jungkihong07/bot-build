import { describe, expect, it, vi } from 'vitest'
import { installAccessPolicy } from '../../lib/access'
import { defaultWizardFormData } from '../../lib/types'

// Construct in local time so the timestamp matches formatTimestamp's local getters
// regardless of the machine timezone.
const FIXED_DATE = new Date(2024, 2, 15, 9, 5, 3)
const FIXED_TS = '20240315-090503'

const baseAccess = JSON.stringify({ dmPolicy: 'pairing', groups: {} }, null, 2)

describe('installAccessPolicy', () => {
  it('adds new channel groups, writes backup then main file, returns correct log and file', () => {
    const readFile = vi.fn(() => baseAccess)
    const writeFile = vi.fn()
    const now = () => FIXED_DATE

    const result = installAccessPolicy(
      { ...defaultWizardFormData, routeMode: 'channels' },
      ['ch-aaa', 'ch-bbb'],
      { homeDir: '/fake/home', readFile, writeFile, now },
    )

    expect(writeFile).toHaveBeenCalledTimes(2)

    // First call: backup
    const [backupPath, backupContent] = writeFile.mock.calls[0] as [string, string]
    expect(backupPath).toBe(`/fake/home/.claude/channels/discord/access.json.bak.${FIXED_TS}`)
    expect(backupContent).toBe(baseAccess)

    // Second call: updated main file
    const [mainPath, mainContent] = writeFile.mock.calls[1] as [string, string]
    expect(mainPath).toBe('/fake/home/.claude/channels/discord/access.json')
    const parsed = JSON.parse(mainContent) as { groups: Record<string, { requireMention: boolean; allowFrom: unknown[] }> }
    expect(parsed.groups['ch-aaa']).toEqual({ requireMention: true, allowFrom: [] })
    expect(parsed.groups['ch-bbb']).toEqual({ requireMention: true, allowFrom: [] })

    expect(result.logs[0]).toContain('2개')
    expect(result.files).toEqual(['~/.claude/channels/discord/access.json'])
  })

  it('is idempotent: does not write when all channelIds already exist in groups', () => {
    const existing = JSON.stringify({
      dmPolicy: 'pairing',
      groups: {
        'ch-aaa': { requireMention: true, allowFrom: [] },
        'ch-bbb': { requireMention: false, allowFrom: ['user1'] },
      },
    }, null, 2)

    const readFile = vi.fn(() => existing)
    const writeFile = vi.fn()

    const result = installAccessPolicy(
      { ...defaultWizardFormData, routeMode: 'channels' },
      ['ch-aaa', 'ch-bbb'],
      { homeDir: '/fake/home', readFile, writeFile, now: () => FIXED_DATE },
    )

    expect(writeFile).not.toHaveBeenCalled()
    expect(result.logs[0]).toContain('변경 없음')
    expect(result.files).toEqual([])
  })

  it('does not write when routeMode is dm', () => {
    const readFile = vi.fn(() => baseAccess)
    const writeFile = vi.fn()

    const result = installAccessPolicy(
      { ...defaultWizardFormData, routeMode: 'dm' },
      ['ch-aaa'],
      { homeDir: '/fake/home', readFile, writeFile, now: () => FIXED_DATE },
    )

    expect(writeFile).not.toHaveBeenCalled()
    expect(result.logs).toEqual(['추가 채널 없음 - access 정책 유지'])
    expect(result.files).toEqual([])
  })

  it('does not write when channelIds is empty', () => {
    const readFile = vi.fn(() => baseAccess)
    const writeFile = vi.fn()

    const result = installAccessPolicy(
      { ...defaultWizardFormData, routeMode: 'channels' },
      [],
      { homeDir: '/fake/home', readFile, writeFile, now: () => FIXED_DATE },
    )

    expect(writeFile).not.toHaveBeenCalled()
    expect(result.logs).toEqual(['추가 채널 없음 - access 정책 유지'])
    expect(result.files).toEqual([])
  })

  it('returns early without writing when access.json is missing', () => {
    const readFile = vi.fn(() => null)
    const writeFile = vi.fn()

    const result = installAccessPolicy(
      { ...defaultWizardFormData, routeMode: 'channels' },
      ['ch-aaa'],
      { homeDir: '/fake/home', readFile, writeFile, now: () => FIXED_DATE },
    )

    expect(writeFile).not.toHaveBeenCalled()
    expect(result.logs).toEqual(['access.json 없음 - 채널 정책 건너뜀'])
    expect(result.files).toEqual([])
  })
})
