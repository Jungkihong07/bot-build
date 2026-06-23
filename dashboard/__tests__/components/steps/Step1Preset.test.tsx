import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Step1Preset } from '../../../components/steps/Step1Preset'

describe('Step1Preset', () => {
  it('renders all preset cards', () => {
    render(<Step1Preset selected={null} onSelect={vi.fn()} onNext={vi.fn()} />)

    expect(screen.getByText(/이메일 비서/)).toBeInTheDocument()
    expect(screen.getByText(/아침 브리핑/)).toBeInTheDocument()
    expect(screen.getByText(/직접 설계/)).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /선택/ })).toHaveLength(6)
  })

  it('selects a preset and enables next', async () => {
    const onSelect = vi.fn()
    render(<Step1Preset selected="A" onSelect={onSelect} onNext={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: /이메일 비서 선택/ }))

    expect(onSelect).toHaveBeenCalledWith('A')
    expect(screen.getByRole('button', { name: '다음' })).not.toBeDisabled()
  })
})
