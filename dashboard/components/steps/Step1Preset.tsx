'use client'

import { PRESET_IDS, PRESETS } from '../../lib/presets'
import type { PresetId } from '../../lib/types'

interface Step1PresetProps {
  selected: PresetId | null
  onSelect: (id: PresetId) => void
  onNext: () => void
}

export function Step1Preset({ selected, onSelect, onNext }: Step1PresetProps) {
  return (
    <section className="flex h-full flex-col">
      <div className="mb-5">
        <p className="text-sm font-medium text-teal-700">1 / 5</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">프리셋 선택</h2>
      </div>

      <div className="grid flex-1 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {PRESET_IDS.map((id) => {
          const preset = PRESETS[id]
          const active = selected === id

          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={active}
              aria-label={`${preset.name} 선택`}
              onClick={() => onSelect(preset.id)}
              className={[
                'min-h-36 rounded-md border bg-white p-4 text-left shadow-sm transition',
                active ? 'border-teal-700 ring-2 ring-teal-100' : 'border-stone-200 hover:border-teal-300',
              ].join(' ')}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-stone-500">{preset.id}</p>
                  <h3 className="mt-1 text-base font-semibold text-stone-950">{preset.name}</h3>
                </div>
                <span className="rounded-full bg-stone-100 px-2 py-1 text-xs font-medium text-stone-600">
                  {preset.category === 'basic' ? '기본' : preset.category === 'advanced' ? '확장' : '직접'}
                </span>
              </div>
              <p className="mt-3 text-sm leading-6 text-stone-600">{preset.summary}</p>
              <p className="mt-3 text-xs text-stone-500">{preset.mcps.length ? preset.mcps.join(' · ') : '사용자 입력'}</p>
            </button>
          )
        })}
      </div>

      <div className="mt-6 flex justify-end border-t border-stone-200 pt-4">
        <button
          type="button"
          onClick={onNext}
          disabled={!selected}
          className="h-10 rounded-md bg-teal-700 px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-stone-300"
        >
          다음
        </button>
      </div>
    </section>
  )
}
