import { describe, expect, it } from 'vitest'
import { getPreset, PRESET_IDS, PRESETS } from '../../lib/presets'

describe('presets', () => {
  it('contains A-H plus Z in display order', () => {
    expect(PRESET_IDS).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'Z'])
    expect(Object.keys(PRESETS)).toHaveLength(9)
  })

  it('preset A configures the calendar and mail manager', () => {
    const preset = getPreset('A')

    expect(preset?.name).toBe('일정·메일 매니저')
    expect(preset?.persona.tone).toBe('subordinate')
    expect(preset?.persona.language).toBe('ko')
    expect(preset?.tasks.daily).toContain('일정')
    expect(preset?.mcps).toEqual(expect.arrayContaining(['gmail', 'calendar']))
  })

  it('returns null for an unknown preset id', () => {
    expect(getPreset('X')).toBeNull()
  })
})
