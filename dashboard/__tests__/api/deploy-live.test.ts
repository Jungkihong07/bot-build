import { EventEmitter } from 'events'
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultWizardFormData } from '../../lib/types'

describe('live deploy safety', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.restoreAllMocks()
    vi.doUnmock('child_process')
    vi.doUnmock('../../app/api/preflight/checks')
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

  it('marks the job as failed when Claude cannot spawn', async () => {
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
    vi.doMock('child_process', () => {
      const spawn = () => {
        const child = new EventEmitter() as EventEmitter & { stdout: EventEmitter; stderr: EventEmitter }
        child.stdout = new EventEmitter()
        child.stderr = new EventEmitter()
        queueMicrotask(() => child.emit('error', new Error('missing claude binary')))
        return child
      }

      return { spawn, default: { spawn } }
    })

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

    expect(text).toContain('claude 실행 실패')
    expect(text).toContain('"error":"claude 실행 실패: missing claude binary"')
  })
})
