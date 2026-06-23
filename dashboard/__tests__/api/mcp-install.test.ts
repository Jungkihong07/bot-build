import { describe, expect, it } from 'vitest'
import { POST } from '../../app/api/mcp/install/route'

describe('POST /api/mcp/install', () => {
  it('rejects a body without id', async () => {
    const req = { json: async () => ({}) } as never
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  it('returns a manual outcome for a manual-tier id without touching the cli', async () => {
    const req = { json: async () => ({ id: 'gmail' }) } as never
    const res = await POST(req)
    const body = await res.json()
    expect(body).toEqual({ id: 'gmail', ok: false, needsAuth: false, error: 'manual' })
  })
})
