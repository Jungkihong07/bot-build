import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultWizardFormData } from '../../lib/types'

describe('live deploy safety', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
    vi.doUnmock('child_process')
    vi.doUnmock('../../app/api/preflight/checks')
    vi.doUnmock('../../lib/provisioner')
    vi.doUnmock('../../lib/discord')
  })

  it('rejects live deployment when preflight fails', async () => {
    vi.doMock('../../app/api/preflight/checks', () => ({
      runPreflight: () => ({
        symlink: true,
        claude: {
          installed: true,
          authenticated: true,
          authMethod: 'oauth',
          apiProvider: 'firstParty',
          error: null,
        },
        token: true,
        chatId: { ok: false, senderId: '413681870828732437' },
        dmPolicy: 'allowlist',
      }),
    }))

    const { POST } = await import('../../app/api/deploy/route')
    const response = await POST(new NextRequest('http://localhost/api/deploy', {
      method: 'POST',
      body: JSON.stringify({ dryRun: false, formData: defaultWizardFormData }),
    }))

    expect(response.status).toBe(412)
    expect(await response.json()).toMatchObject({ error: 'preflight_failed' })
  })

  it('uses deterministic provisioning for live deployment instead of spawning claude -p', async () => {
    const detectChannelsState = vi.fn(() => ({
      channelsRunning: true,
      channelsCwd: '/Users/gihong_noteubug/Documents/project/study/marketing-os-mcp-setup/bot-build',
      pid: null,
    }))
    const provisionBot = vi.fn(() => ({
      logs: ['[1/6] preflight 통과', '[6/6] channels 세션 확인 완료', '봇 준비 완료'],
      files: ['CLAUDE.md', '.claude/settings.json'],
    }))
    const restartChannelsSession = vi.fn(() => ['channels 세션 재시작 건너뜀 - 실행 중 세션 없음'])

    vi.doMock('../../app/api/preflight/checks', () => ({
      runPreflight: () => ({
        symlink: true,
        claude: {
          installed: true,
          authenticated: true,
          authMethod: 'oauth',
          apiProvider: 'firstParty',
          error: null,
        },
        token: true,
        chatId: { ok: true, senderId: '413681870828732437' },
        dmPolicy: 'allowlist',
      }),
    }))
    vi.doMock('child_process', () => ({
      spawn: () => {
        throw new Error('claude -p should not be spawned for live deploy')
      },
      spawnSync: () => {
        throw new Error('live deploy route test should not inspect processes directly')
      },
      default: {
        spawn: () => {
          throw new Error('claude -p should not be spawned for live deploy')
        },
        spawnSync: () => {
          throw new Error('live deploy route test should not inspect processes directly')
        },
      },
    }))
    vi.doMock('../../lib/provisioner', () => ({
      detectChannelsState,
      provisionBot,
      restartChannelsSession,
    }))
    const notifyDeployment = vi.fn(async () => ({ ok: true, status: 200, logs: ['Discord 배포 완료 알림 전송됨 ✅'] }))
    vi.doMock('../../lib/discord', () => ({ notifyDeployment }))

    const { POST } = await import('../../app/api/deploy/route')
    const { GET } = await import('../../app/api/status/[jobId]/route')

    const response = await POST(new NextRequest('http://localhost/api/deploy', {
      method: 'POST',
      body: JSON.stringify({ dryRun: false, formData: defaultWizardFormData }),
    }))
    const body = await response.json()

    const status = await GET(new NextRequest(`http://localhost/api/status/${body.jobId}`), {
      params: Promise.resolve({ jobId: body.jobId }),
    })
    const text = await status.text()

    expect(detectChannelsState).toHaveBeenCalledTimes(1)
    expect(provisionBot).toHaveBeenCalledTimes(1)
    expect(notifyDeployment).toHaveBeenCalledTimes(1)
    expect(text).toContain('[1/6] preflight 통과')
    expect(text).toContain('봇 준비 완료')
    expect(text).toContain('Discord 배포 완료 알림 전송됨')
    expect(text).toContain('CLAUDE.md')
    expect(text).toContain('"done":true')
  })

  it('does not mark deploy complete when the Discord confirmation fails', async () => {
    vi.doMock('../../app/api/preflight/checks', () => ({
      runPreflight: () => ({
        symlink: true,
        claude: { installed: true, authenticated: true, authMethod: 'oauth', apiProvider: 'firstParty', error: null },
        token: true,
        chatId: { ok: true, senderId: '413681870828732437' },
        dmPolicy: 'allowlist',
      }),
    }))
    vi.doMock('../../lib/provisioner', () => ({
      detectChannelsState: vi.fn(() => ({ channelsRunning: true, channelsCwd: '/x', pid: null })),
      provisionBot: vi.fn(() => ({ logs: ['[1/6] preflight 통과'], files: ['CLAUDE.md'] })),
      restartChannelsSession: vi.fn(() => []),
    }))
    vi.doMock('../../lib/discord', () => ({
      notifyDeployment: vi.fn(async () => ({ ok: false, status: 403, error: 'forbidden', logs: ['Discord 알림 전송 실패 (HTTP 403)'] })),
    }))

    const { POST } = await import('../../app/api/deploy/route')
    const { GET } = await import('../../app/api/status/[jobId]/route')

    const response = await POST(new NextRequest('http://localhost/api/deploy', {
      method: 'POST',
      body: JSON.stringify({ dryRun: false, formData: defaultWizardFormData }),
    }))
    const body = await response.json()
    const status = await GET(new NextRequest(`http://localhost/api/status/${body.jobId}`), {
      params: Promise.resolve({ jobId: body.jobId }),
    })
    const text = await status.text()

    expect(text).toContain('Discord 알림 전송 실패')
    expect(text).toContain('"error"')
    expect(text).not.toContain('"done":true')
  })
})
