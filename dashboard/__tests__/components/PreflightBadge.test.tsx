import { render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PreflightBadge } from '../../components/PreflightBadge'
import type { PreflightResult } from '../../lib/types'

const passingPreflight: PreflightResult = {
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
  dmPolicy: 'pairing',
}

describe('PreflightBadge', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('allows live deployment when Discord DM policy is configured for pairing', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      json: async () => passingPreflight,
    } as Response)
    const onResult = vi.fn()

    render(<PreflightBadge onResult={onResult} />)

    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true))
  })
})
