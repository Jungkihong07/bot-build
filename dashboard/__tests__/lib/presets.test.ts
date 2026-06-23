import { describe, expect, it } from 'vitest'
import { getPreset, PRESET_IDS, PRESETS } from '../../lib/presets'

describe('presets', () => {
  it('contains the personal-productivity lineup A-E plus Z in display order', () => {
    expect(PRESET_IDS).toEqual(['A', 'B', 'C', 'D', 'E', 'Z'])
    expect(Object.keys(PRESETS)).toHaveLength(6)
  })

  it('preset A is the email assistant with valid auto-derived permissions', () => {
    const preset = getPreset('A')

    expect(preset?.name).toContain('이메일 비서')
    expect(preset?.persona.language).toBe('ko')
    expect(preset?.routeMode).toBe('dm')
    expect(preset?.tasks.daily).toContain('메일')
    expect(preset?.mcps).toEqual(['gmail'])
    expect(preset?.permissions.deny).toContain('mcp__gmail__delete_*')
  })

  it('every preset routes to Discord DM and carries only valid tool-pattern permissions', () => {
    for (const id of PRESET_IDS) {
      const preset = getPreset(id)!
      expect(preset.routeMode).toBe('dm')
      const all = [...preset.permissions.allow, ...preset.permissions.approvalRequired, ...preset.permissions.deny]
      for (const entry of all) {
        expect(entry.startsWith('mcp__'), `${id}: ${entry} should be a tool pattern`).toBe(true)
      }
    }
  })

  it('returns null for an unknown preset id', () => {
    expect(getPreset('X')).toBeNull()
  })
})
