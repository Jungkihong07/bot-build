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
  it('keeps spaces and commas visible while editing permission lists', async () => {
    const onPermissionsChange = vi.fn()
    render(<Step4Harness onPermissionsChange={onPermissionsChange} />)

    await userEvent.type(screen.getByLabelText('자동 OK'), '일정 조회, 메일 요약')

    expect(screen.getByLabelText('자동 OK')).toHaveValue('일정 조회, 메일 요약')
    expect(onPermissionsChange).toHaveBeenLastCalledWith({ allow: ['일정 조회', '메일 요약'] })
  })
})
