import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Step5Deploy } from '../../../components/steps/Step5Deploy'
import { defaultWizardFormData } from '../../../lib/types'

describe('Step5Deploy', () => {
  it('gates live deployment until preflight passes', () => {
    render(<Step5Deploy formData={defaultWizardFormData} preflightOk={false} mcpStatuses={[]} onPrev={() => {}} />)

    expect(screen.getByRole('button', { name: '실제 배포' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '검증 생성' })).not.toBeDisabled()
  })
})
