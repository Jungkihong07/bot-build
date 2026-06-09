import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Sidebar } from '../../components/Sidebar'

describe('Sidebar', () => {
  it('renders the five wizard steps', () => {
    render(<Sidebar currentStep={1} onStepClick={vi.fn()} preflightOk={false} />)

    expect(screen.getByText('프리셋')).toBeInTheDocument()
    expect(screen.getByText('페르소나')).toBeInTheDocument()
    expect(screen.getByText('업무')).toBeInTheDocument()
    expect(screen.getByText('권한')).toBeInTheDocument()
    expect(screen.getByText('검증')).toBeInTheDocument()
  })

  it('marks the current step as active and calls onStepClick', async () => {
    const onStepClick = vi.fn()
    render(<Sidebar currentStep={2} onStepClick={onStepClick} preflightOk={true} />)

    expect(screen.getByRole('button', { name: /2 페르소나/ })).toHaveAttribute('aria-current', 'step')
    await userEvent.click(screen.getByRole('button', { name: /3 업무/ }))
    expect(onStepClick).toHaveBeenCalledWith(3)
  })
})
