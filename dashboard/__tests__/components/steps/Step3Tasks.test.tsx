import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Step3Tasks } from '../../../components/steps/Step3Tasks'
import type { RouteMode } from '../../../lib/types'

function Step3Harness({
  onRouteModeChange,
  onMcpsChange,
}: {
  onRouteModeChange: (routeMode: RouteMode) => void
  onMcpsChange: (mcps: string[]) => void
}) {
  const [routeMode, setRouteMode] = useState<RouteMode>('dm')
  const [mcps, setMcps] = useState<string[]>([])

  function handleRouteModeChange(next: RouteMode) {
    setRouteMode(next)
    onRouteModeChange(next)
  }

  function handleMcpsChange(next: string[]) {
    setMcps(next)
    onMcpsChange(next)
  }

  return (
    <Step3Tasks
      value={{ daily: '', weekly: '', instant: '' }}
      routeMode={routeMode}
      mcps={mcps}
      onChange={vi.fn()}
      onRouteModeChange={handleRouteModeChange}
      onMcpsChange={handleMcpsChange}
      onNext={vi.fn()}
      onPrev={vi.fn()}
    />
  )
}

describe('Step3Tasks', () => {
  it('edits route mode and MCP list via text input', async () => {
    const onRouteModeChange = vi.fn()
    const onMcpsChange = vi.fn()

    render(<Step3Harness onRouteModeChange={onRouteModeChange} onMcpsChange={onMcpsChange} />)

    await userEvent.click(screen.getByRole('button', { name: '채널 분리' }))
    await userEvent.type(screen.getByLabelText('필요 MCP'), 'slack, notion')

    expect(onRouteModeChange).toHaveBeenCalledWith('channels')
    expect(onMcpsChange).toHaveBeenLastCalledWith(['slack', 'notion'])
  })

  it('toggles common MCP chips', async () => {
    const onMcpsChange = vi.fn()
    render(<Step3Harness onRouteModeChange={vi.fn()} onMcpsChange={onMcpsChange} />)

    await userEvent.click(screen.getByRole('button', { name: 'Gmail' }))
    expect(onMcpsChange).toHaveBeenLastCalledWith(['gmail'])

    await userEvent.click(screen.getByRole('button', { name: 'Notion' }))
    expect(onMcpsChange).toHaveBeenLastCalledWith(['gmail', 'notion'])

    await userEvent.click(screen.getByRole('button', { name: 'Gmail' }))
    expect(onMcpsChange).toHaveBeenLastCalledWith(['notion'])
  })

  it('explains each route mode with hover tooltips', () => {
    render(<Step3Harness onRouteModeChange={vi.fn()} onMcpsChange={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'DM 통합' })).toHaveAttribute('aria-describedby', 'route-tooltip-dm')
    expect(screen.getByRole('button', { name: '채널 분리' })).toHaveAttribute('aria-describedby', 'route-tooltip-channels')
    expect(screen.getByText('한 사람과의 DM에 브리핑, 알림, 질의응답을 모두 모읍니다.')).toBeInTheDocument()
    expect(screen.getByText('브리핑, 긴급 알림, 주간 요약을 업무별 Discord 채널로 나눕니다.')).toBeInTheDocument()
  })
})
