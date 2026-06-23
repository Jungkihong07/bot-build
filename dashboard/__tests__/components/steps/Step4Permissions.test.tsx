import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Step4Permissions } from '../../../components/steps/Step4Permissions'
import type { PermissionsForm } from '../../../lib/types'

function Step4Harness({
  onPermissionsChange,
  mcps = [],
}: {
  onPermissionsChange: (value: Partial<PermissionsForm>) => void
  mcps?: string[]
}) {
  const [permissions, setPermissions] = useState<PermissionsForm>({
    allow: [],
    approvalRequired: [],
    deny: [],
  })

  function handleChange(value: Partial<PermissionsForm>) {
    setPermissions((current) => ({ ...current, ...value }))
    onPermissionsChange(value)
  }

  return <Step4Permissions value={permissions} mcps={mcps} onChange={handleChange} onNext={vi.fn()} onPrev={vi.fn()} />
}

describe('Step4Permissions', () => {
  it('adds a tag when Enter is pressed and calls onChange with array', async () => {
    const onPermissionsChange = vi.fn()
    render(<Step4Harness onPermissionsChange={onPermissionsChange} />)

    const input = screen.getByLabelText('자동 OK')
    await userEvent.type(input, '일정 조회{Enter}')

    expect(screen.getByText('일정 조회')).toBeInTheDocument()
    expect(onPermissionsChange).toHaveBeenCalledWith({ allow: ['일정 조회'] })
  })

  it('splits on comma and creates multiple tags', async () => {
    const onPermissionsChange = vi.fn()
    render(<Step4Harness onPermissionsChange={onPermissionsChange} />)

    const input = screen.getByLabelText('자동 OK')
    await userEvent.type(input, '일정 조회,메일 요약{Enter}')

    expect(screen.getByText('일정 조회')).toBeInTheDocument()
    expect(screen.getByText('메일 요약')).toBeInTheDocument()
    expect(onPermissionsChange).toHaveBeenLastCalledWith({ allow: ['일정 조회', '메일 요약'] })
  })

  it('removes a tag when the delete button is clicked', async () => {
    const onPermissionsChange = vi.fn()
    render(<Step4Harness onPermissionsChange={onPermissionsChange} />)

    const input = screen.getByLabelText('자동 OK')
    await userEvent.type(input, '삭제할항목{Enter}')
    expect(screen.getByText('삭제할항목')).toBeInTheDocument()

    await userEvent.click(screen.getByLabelText('삭제할항목 삭제'))
    expect(screen.queryByText('삭제할항목')).not.toBeInTheDocument()
    expect(onPermissionsChange).toHaveBeenLastCalledWith({ allow: [] })
  })

  it('auto-applies valid MCP-based permissions and never shows bare-wildcard chips', async () => {
    render(<Step4Harness onPermissionsChange={vi.fn()} mcps={['gmail']} />)

    // permissions are auto-filled with valid tool patterns — no click needed
    expect(await screen.findByText('mcp__gmail__search_*')).toBeInTheDocument()
    expect(screen.getByText('mcp__gmail__send_*')).toBeInTheDocument()
    // the old invalid bare-wildcard suggestions are gone
    expect(screen.queryByRole('button', { name: '+ list_*' })).not.toBeInTheDocument()
  })

  it('flags a manually typed invalid permission so the user sees it will be ignored', async () => {
    render(<Step4Harness onPermissionsChange={vi.fn()} />)

    const input = screen.getByLabelText('금지')
    await userEvent.type(input, '메일 삭제{Enter}')

    expect(screen.getByTitle(/유효한 도구 패턴이 아니/)).toBeInTheDocument()

    // a valid pattern is NOT flagged
    await userEvent.type(screen.getByLabelText('자동 OK'), 'mcp__gmail__get_*{Enter}')
    expect(screen.getByText('mcp__gmail__get_*').closest('span')).not.toHaveAttribute('title')
  })

  it('applies MCP-based recommended permissions on click', async () => {
    const onPermissionsChange = vi.fn()
    render(<Step4Harness onPermissionsChange={onPermissionsChange} mcps={['gmail']} />)

    await userEvent.click(screen.getByRole('button', { name: '추천 권한 적용' }))

    expect(onPermissionsChange).toHaveBeenCalledWith(
      expect.objectContaining({
        allow: expect.arrayContaining(['mcp__gmail__search_*']),
        approvalRequired: expect.arrayContaining(['mcp__gmail__send_*']),
        deny: expect.arrayContaining(['mcp__gmail__delete_*']),
      }),
    )
    expect(screen.getByText('mcp__gmail__send_*')).toBeInTheDocument()
  })
})
