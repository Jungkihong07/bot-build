import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Step4Permissions } from '../../../components/steps/Step4Permissions'
import type { PermissionsForm } from '../../../lib/types'

function Step4Harness({ onPermissionsChange }: { onPermissionsChange: (value: Partial<PermissionsForm>) => void }) {
  const [permissions, setPermissions] = useState<PermissionsForm>({
    allow: [],
    approvalRequired: [],
    deny: [],
  })

  function handleChange(value: Partial<PermissionsForm>) {
    setPermissions((current) => ({ ...current, ...value }))
    onPermissionsChange(value)
  }

  return <Step4Permissions value={permissions} onChange={handleChange} onNext={vi.fn()} onPrev={vi.fn()} />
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
})
