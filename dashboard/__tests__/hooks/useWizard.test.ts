import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useWizard } from '../../hooks/useWizard'

describe('useWizard', () => {
  it('starts at step 1 with empty form data', () => {
    const { result } = renderHook(() => useWizard())

    expect(result.current.currentStep).toBe(1)
    expect(result.current.formData.preset).toBeNull()
  })

  it('does not move below step 1 or above step 5', () => {
    const { result } = renderHook(() => useWizard())

    act(() => result.current.prevStep())
    expect(result.current.currentStep).toBe(1)

    act(() => {
      result.current.nextStep()
      result.current.nextStep()
      result.current.nextStep()
      result.current.nextStep()
      result.current.nextStep()
    })
    expect(result.current.currentStep).toBe(5)
  })

  it('fills persona, tasks, and permissions when a preset is selected', () => {
    const { result } = renderHook(() => useWizard())

    act(() => result.current.setPreset('A'))

    expect(result.current.formData.preset).toBe('A')
    expect(result.current.formData.persona.tone).toBe('friendly')
    expect(result.current.formData.routeMode).toBe('dm')
    expect(result.current.formData.tasks.daily).toContain('메일')
    // presets now use valid MCP tool patterns, not prose labels
    expect(result.current.formData.permissions.deny).toContain('mcp__gmail__delete_*')
    expect(result.current.formData.permissions.allow).toContain('mcp__gmail__search_*')
  })

  it('merges partial form updates', () => {
    const { result } = renderHook(() => useWizard())

    act(() => result.current.updatePersona({ signature: '대표님,' }))
    act(() => result.current.updateTasks({ instant: 'VIP 알림' }))

    expect(result.current.formData.persona.signature).toBe('대표님,')
    expect(result.current.formData.tasks.instant).toBe('VIP 알림')
    expect(result.current.formData.tasks.daily).toBe('')
  })

  it('updates route mode and MCP list for custom bot setups', () => {
    const { result } = renderHook(() => useWizard())

    act(() => result.current.setRouteMode('channels'))
    act(() => result.current.updateMcps(['gmail', 'notion']))

    expect(result.current.formData.routeMode).toBe('channels')
    expect(result.current.formData.mcps).toEqual(['gmail', 'notion'])
  })

  it('stores mcp connection statuses', () => {
    const { result } = renderHook(() => useWizard())
    expect(result.current.mcpStatuses).toEqual([])
    act(() => result.current.setMcpStatuses([{ id: 'firecrawl', tier: 'key', state: 'connected' }]))
    expect(result.current.mcpStatuses[0].state).toBe('connected')
  })
})
