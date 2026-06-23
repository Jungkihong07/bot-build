import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Step3Tasks } from '../../../components/steps/Step3Tasks'
import type { TasksForm } from '../../../lib/types'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) =>
    String(url).startsWith('/api/mcp/status')
      ? ({ ok: true, json: async () => [] } as Response)
      : ({ ok: true, json: async () => ({ ok: true, needsAuth: false }) } as Response),
  ))
})
afterEach(() => { vi.unstubAllGlobals() })

describe('Step3Tasks', () => {
  it('auto-detects MCP ids from the task text', async () => {
    const seen: string[][] = []
    function Harness() {
      const [tasks, setTasks] = useState<TasksForm>({ daily: '', weekly: '', instant: '' })
      const [mcps, setMcps] = useState<string[]>([])
      return (
        <Step3Tasks
          value={tasks} mcps={mcps}
          onChange={(v) => setTasks((c) => ({ ...c, ...v }))}
          onMcpsChange={(m) => { setMcps(m); seen.push(m) }}
          onNext={() => {}} onPrev={() => {}}
        />
      )
    }
    render(<Harness />)
    await userEvent.type(screen.getByLabelText('매일'), '오늘 일정과 새 메일을 통합 브리핑')
    await waitFor(() => expect(seen.some((m) => m.includes('gmail') && m.includes('calendar'))).toBe(true))
  })
})
