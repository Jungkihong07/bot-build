import { describe, expect, it } from 'vitest'
import { GET } from '../../app/api/mcp/status/route'

describe('GET /api/mcp/status', () => {
  it('returns statuses for the requested ids', async () => {
    const req = { nextUrl: new URL('http://x/api/mcp/status?ids=gmail,firecrawl') } as never
    const res = await GET(req)
    const body = await res.json()
    expect(body.map((s: { id: string }) => s.id)).toEqual(['gmail', 'firecrawl'])
  })

  it('returns empty array when ids missing', async () => {
    const req = { nextUrl: new URL('http://x/api/mcp/status') } as never
    const res = await GET(req)
    expect(await res.json()).toEqual([])
  })
})
