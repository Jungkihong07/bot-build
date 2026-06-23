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
      <div className="mb-6">
        <p className="eyebrow">1 / 5</p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-stone-950" style={{ letterSpacing: '-0.02em' }}>프리셋 선택</h2>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--muted)' }}>시작할 봇의 성격을 고르세요. 이후 단계에서 자유롭게 수정할 수 있습니다.</p>
      </div>

      <div className="grid grid-cols-1 content-start gap-3 md:grid-cols-2 xl:grid-cols-3">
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
              className="group relative min-h-[8rem] rounded-xl p-5 text-left transition-all duration-150"
              style={{
                background: active ? 'var(--brand)' : 'var(--surface)',
                border: `1.5px solid ${active ? 'var(--brand)' : 'var(--border)'}`,
                boxShadow: active
                  ? '0 4px 16px -2px rgba(13,122,107,0.30), 0 2px 6px -2px rgba(13,122,107,0.15)'
                  : 'var(--shadow-sm)',
                transform: active ? 'translateY(-1px)' : 'translateY(0)',
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  e.currentTarget.style.borderColor = 'rgba(13,122,107,0.4)'
                  e.currentTarget.style.boxShadow = 'var(--shadow-md)'
                  e.currentTarget.style.transform = 'translateY(-1px)'
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  e.currentTarget.style.borderColor = 'var(--border)'
                  e.currentTarget.style.boxShadow = 'var(--shadow-sm)'
                  e.currentTarget.style.transform = 'translateY(0)'
                }
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span
                    className="keycap mt-0.5 h-7 w-7 shrink-0 text-xs"
                    style={
                      active
                        ? { background: 'rgba(255,255,255,0.18)', color: '#fff', border: '1px solid rgba(255,255,255,0.35)' }
                        : { background: 'var(--surface-sub)', color: 'var(--muted)', border: '1px solid var(--border)' }
                    }
                  >
                    {preset.id}
                  </span>
                  <h3
                    className="mt-0.5 text-base font-semibold leading-snug"
                    style={{ color: active ? '#fff' : 'var(--foreground)' }}
                  >
                    {preset.name}
                  </h3>
                </div>
                <span
                  className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold"
                  style={
                    active
                      ? { background: 'rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.9)' }
                      : { background: 'var(--surface-sub)', color: 'var(--muted)' }
                  }
                >
                  {preset.category === 'basic' ? '기본' : preset.category === 'advanced' ? '확장' : '직접'}
                </span>
              </div>
              <p
                className="mt-3 text-sm leading-6"
                style={{ color: active ? 'rgba(255,255,255,0.85)' : 'var(--muted)' }}
              >
                {preset.summary}
              </p>
              <p
                className="mt-3 text-xs font-mono"
                style={{ color: active ? 'rgba(255,255,255,0.5)' : 'var(--subtle)' }}
              >
                {preset.mcps.length ? preset.mcps.join(' · ') : '사용자 입력'}
              </p>
            </button>
          )
        })}
      </div>

      <div
        className="mt-auto flex justify-end border-t pt-5"
        style={{ borderColor: 'var(--border)' }}
      >
        <button
          type="button"
          onClick={onNext}
          disabled={!selected}
          className="btn-primary"
        >
          다음
        </button>
      </div>
    </section>
  )
}
