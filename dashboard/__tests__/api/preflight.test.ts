import { afterEach, describe, expect, it, vi } from 'vitest'
import { existsSync, readFileSync } from 'fs'

const fsMocks = vi.hoisted(() => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
}))

vi.mock('fs', () => ({
  default: {
    existsSync: fsMocks.existsSync,
    readFileSync: fsMocks.readFileSync,
  },
  existsSync: fsMocks.existsSync,
  readFileSync: fsMocks.readFileSync,
}))

import { checkChatId, checkDmPolicy, checkToken } from '../../app/api/preflight/checks'

describe('preflight checks', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('returns false when Discord token file does not exist', () => {
    vi.mocked(existsSync).mockReturnValue(false)

    expect(checkToken()).toBe(false)
  })

  it('returns false when Discord token is missing', () => {
    vi.mocked(existsSync).mockReturnValue(true)
    vi.mocked(readFileSync).mockReturnValue('OTHER=value')

    expect(checkToken()).toBe(false)
  })

  it('returns true when Discord token exists', () => {
    vi.mocked(existsSync).mockReturnValue(true)
    vi.mocked(readFileSync).mockReturnValue('DISCORD_BOT_TOKEN=abc123')

    expect(checkToken()).toBe(true)
  })

  it('reads dmPolicy from access.json', () => {
    vi.mocked(existsSync).mockReturnValue(true)
    vi.mocked(readFileSync).mockReturnValue(JSON.stringify({ dmPolicy: 'allowlist' }))

    expect(checkDmPolicy()).toBe('allowlist')
  })

  it('finds an approved chat id', () => {
    vi.mocked(existsSync).mockReturnValue(true)
    vi.mocked(readFileSync).mockReturnValue(JSON.stringify({ allowFrom: ['123'] }))

    expect(checkChatId()).toEqual({ ok: true, senderId: '123' })
  })
})
