import { describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'
import { GET as getStatus } from '../../app/api/status/[jobId]/route'
import { POST as postDeploy } from '../../app/api/deploy/route'
import { defaultWizardFormData } from '../../lib/types'

describe('deploy route', () => {
  it('creates a dry-run bot job and exposes status logs', async () => {
    const request = new NextRequest('http://localhost/api/deploy', {
      method: 'POST',
      body: JSON.stringify({
        dryRun: true,
        formData: {
          ...defaultWizardFormData,
          preset: 'A',
          persona: {
            signature: '대표님,',
            tone: 'subordinate',
            language: 'ko',
            maxLines: 5,
          },
        },
      }),
    })

    const response = await postDeploy(request)
    const body = await response.json()

    expect(body.jobId).toMatch(/^deploy-/)
    expect(body.mode).toBe('dry-run')

    const status = await getStatus(new NextRequest(`http://localhost/api/status/${body.jobId}`), {
      params: Promise.resolve({ jobId: body.jobId }),
    })
    const text = await status.text()

    expect(text).toContain('봇 생성 검증 완료')
    expect(text).toContain('bot-runtime-manifest.json')
    expect(text).toContain('"done":true')
  })
})
