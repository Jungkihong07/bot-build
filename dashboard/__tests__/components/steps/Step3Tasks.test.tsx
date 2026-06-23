import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Step3Tasks } from '../../../components/steps/Step3Tasks'
import type { TasksForm } from '../../../lib/types'

function Step3Harness() {
  const [tasks, setTasks] = useState<TasksForm>({ daily: '', weekly: '', instant: '' })
  const [mcps, setMcps] = useState<string[]>([])

  return (
    <Step3Tasks
      value={tasks}
      mcps={mcps}
      onChange={(value) => setTasks((current) => ({ ...current, ...value }))}
      onMcpsChange={setMcps}
      onNext={() => {}}
      onPrev={() => {}}
    />
  )
}

describe('Step3Tasks', () => {
  it('auto-detects MCPs from the task text and shows them as read-only chips', async () => {
    render(<Step3Harness />)

    // no manual MCP picker, no routing toggle
    expect(screen.queryByRole('button', { name: '채널 분리' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('필요 MCP')).not.toBeInTheDocument()
    expect(screen.getByText('업무를 입력하면 여기에 표시됩니다.')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('매일'), '오늘 일정과 새 메일을 통합 브리핑')

    // gmail + calendar inferred from "메일" and "일정"
    expect(await screen.findByText('Gmail')).toBeInTheDocument()
    expect(screen.getByText('Calendar')).toBeInTheDocument()
  })

  it('updates detected MCPs as the task description changes', async () => {
    render(<Step3Harness />)

    await userEvent.type(screen.getByLabelText('매일'), '노션에 트렌드 정리')

    expect(await screen.findByText('Firecrawl')).toBeInTheDocument()
    expect(screen.getByText('Notion')).toBeInTheDocument()
  })
})
