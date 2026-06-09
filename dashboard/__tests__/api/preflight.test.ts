import { afterEach, describe, expect, it, vi } from 'vitest'
import { existsSync, readFileSync } from 'fs'
import { spawnSync } from 'child_process'

const fsMocks = vi.hoisted(() => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
}))
const childProcessMocks = vi.hoisted(() => ({
  spawnSync: vi.fn(),
}))

vi.mock('fs', () => ({
  default: {
    existsSync: fsMocks.existsSync,
    readFileSync: fsMocks.readFileSync,
  },
  existsSync: fsMocks.existsSync,
  readFileSync: fsMocks.readFileSync,
}))
vi.mock('child_process', () => ({
  default: {
    spawnSync: childProcessMocks.spawnSync,
  },
  spawnSync: childProcessMocks.spawnSync,
}))

import { checkChatId, checkClaudeCli, checkDmPolicy, checkToken } from '../../app/api/preflight/checks'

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

  it('reports Claude CLI as missing when auth status cannot spawn', () => {
    vi.mocked(spawnSync).mockReturnValue({
      error: new Error('spawn claude ENOENT'),
    } as ReturnType<typeof spawnSync>)

    expect(checkClaudeCli()).toEqual({
      installed: false,
      authenticated: false,
      authMethod: null,
      apiProvider: null,
      error: 'spawn claude ENOENT',
    })
  })

  it('reports Claude CLI as logged out without invoking print mode', () => {
    vi.mocked(spawnSync).mockReturnValue({
      status: 1,
      stdout: JSON.stringify({ loggedIn: false, authMethod: 'none', apiProvider: 'firstParty' }),
      stderr: '',
    } as ReturnType<typeof spawnSync>)

    expect(checkClaudeCli()).toEqual({
      installed: true,
      authenticated: false,
      authMethod: 'none',
      apiProvider: 'firstParty',
      error: 'Claude CLI is not logged in',
    })
    expect(spawnSync).toHaveBeenCalledWith('claude', ['auth', 'status'], expect.any(Object))
  })

  it('reports Claude CLI as authenticated when auth status is logged in', () => {
    vi.mocked(spawnSync).mockReturnValue({
      status: 0,
      stdout: JSON.stringify({ loggedIn: true, authMethod: 'oauth', apiProvider: 'firstParty' }),
      stderr: '',
    } as ReturnType<typeof spawnSync>)

    expect(checkClaudeCli()).toEqual({
      installed: true,
      authenticated: true,
      authMethod: 'oauth',
      apiProvider: 'firstParty',
      error: null,
    })
  })
})
