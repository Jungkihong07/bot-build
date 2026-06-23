import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { McpConnect } from '../../components/McpConnect'
import type { McpConnectionStatus } from '../../lib/mcpStatus'

function mockFetch(statuses: McpConnectionStatus[], installBody: unknown = { ok: true, needsAuth: false }) {
  return vi.fn(async (url: string) => {
    if (String(url).startsWith('/api/mcp/status')) {
      return { ok: true, json: async () => statuses } as Response
    }
    return { ok: true, json: async () => installBody } as Response
  })
}

beforeEach(() => { vi.stubGlobal('fetch', mockFetch([])) })
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('McpConnect (full)', () => {
  it('renders a manual guidance card for a manual-tier mcp', async () => {
    vi.stubGlobal('fetch', mockFetch([{ id: 'gmail', tier: 'manual', state: 'manual' }]))
    render(<McpConnect mcps={['gmail']} mode="full" />)
    expect(await screen.findByText('Gmail')).toBeInTheDocument()
    expect(screen.getByText('수동 설정 필요:')).toBeInTheDocument()
  })

  it('shows a key input for a key-tier mcp and installs with the secret', async () => {
    const fetchMock = mockFetch([{ id: 'firecrawl', tier: 'key', state: 'not-installed' }])
    vi.stubGlobal('fetch', fetchMock)
    render(<McpConnect mcps={['firecrawl']} mode="full" />)

    const input = await screen.findByLabelText('FIRECRAWL_API_KEY')
    await userEvent.type(input, 'sk-xyz')
    await userEvent.click(screen.getByRole('button', { name: '연결' }))

    await waitFor(() => {
      const installCall = fetchMock.mock.calls.find((c) => String(c[0]).includes('/api/mcp/install'))
      expect(installCall).toBeTruthy()
      expect(JSON.parse((installCall![1] as RequestInit).body as string)).toEqual({
        id: 'firecrawl', secrets: { FIRECRAWL_API_KEY: 'sk-xyz' },
      })
    })
  })

  it('reports status up via onStatusChange', async () => {
    const statuses: McpConnectionStatus[] = [{ id: 'notion', tier: 'auto', state: 'connected' }]
    vi.stubGlobal('fetch', mockFetch(statuses))
    const onStatusChange = vi.fn()
    render(<McpConnect mcps={['notion']} mode="full" onStatusChange={onStatusChange} />)
    await waitFor(() => expect(onStatusChange).toHaveBeenCalledWith(statuses))
  })
})

describe('McpConnect (summary)', () => {
  it('renders read-only state labels without action controls', async () => {
    vi.stubGlobal('fetch', mockFetch([{ id: 'firecrawl', tier: 'key', state: 'connected' }]))
    render(<McpConnect mcps={['firecrawl']} mode="summary" />)
    expect(await screen.findByText(/Firecrawl/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '연결' })).not.toBeInTheDocument()
  })
})
