'use client'

import type { PersonaForm, PersonaLanguage, PersonaTone } from '../../lib/types'

interface Step2PersonaProps {
  value: PersonaForm
  onChange: (value: Partial<PersonaForm>) => void
  onNext: () => void
  onPrev: () => void
}

const TONES: Array<{ value: PersonaTone; label: string; description: string; example: string }> = [
  { value: 'subordinate', label: '보고형', description: '격식체로 짧고 명확하게 보고', example: '"개발자님, 오늘 미팅 2건이 있습니다."' },
  { value: 'friendly', label: '친근형', description: '캐주얼하고 편안한 말투', example: '"오늘 일정 알려드릴게요! 미팅 2건 있어요."' },
  { value: 'formal', label: '격식형', description: '공식적이고 정중한 표현', example: '"안녕하세요. 오늘 미팅 2건을 안내드립니다."' },
]

const LANGUAGES: Array<{ value: PersonaLanguage; label: string }> = [
  { value: 'ko', label: '한국어' },
  { value: 'en', label: 'English' },
  { value: 'mixed', label: '한/영 혼용' },
]

function buildPreview(value: PersonaForm): string {
  const sig = value.signature || '(시그니처)'
  const tail = value.maxLines <= 5 ? '간결하게 요약합니다.' : '상세하게 정리합니다.'
  const selectedTone = TONES.find((t) => t.value === value.tone)
  const example = selectedTone?.example ?? ''
  return `${sig} ${example.replace(/^"|"$/g, '')} — 최대 ${value.maxLines}줄로 ${tail}`
}

export function Step2Persona({ value, onChange, onNext, onPrev }: Step2PersonaProps) {
  return (
    <section className="flex h-full flex-col">
      <div className="mb-6">
        <p className="eyebrow">2 / 5</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-950" style={{ letterSpacing: '-0.02em' }}>페르소나</h2>
      </div>

      <div
        className="grid gap-5 rounded-xl p-5"
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {/* Signature */}
        <label className="grid gap-2">
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
            시그니처
            <span className="ml-2 font-normal text-sm" style={{ color: 'var(--subtle)' }}>봇이 메시지를 시작할 때 쓰는 호칭</span>
          </span>
          <input
            value={value.signature}
            onChange={(event) => onChange({ signature: event.target.value })}
            className="field-input h-11 px-3"
            placeholder="예: 대표님,"
          />
        </label>

        {/* Tone */}
        <div className="grid gap-2">
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>말투</span>
          <div className="grid gap-2 sm:grid-cols-3">
            {TONES.map((tone) => {
              const active = value.tone === tone.value
              return (
                <button
                  key={tone.value}
                  type="button"
                  onClick={() => onChange({ tone: tone.value })}
                  className="grid gap-1.5 rounded-xl p-3.5 text-left transition-all duration-150"
                  style={{
                    background: active ? 'var(--brand-dim)' : 'var(--surface-sub)',
                    border: `1.5px solid ${active ? 'rgba(13,122,107,0.4)' : 'transparent'}`,
                    boxShadow: active ? '0 0 0 1px rgba(13,122,107,0.15)' : 'none',
                  }}
                >
                  <span
                    className="text-sm font-semibold"
                    style={{ color: active ? 'var(--brand-text)' : 'var(--foreground)' }}
                  >
                    {tone.label}
                  </span>
                  <span className="text-xs" style={{ color: 'var(--muted)' }}>{tone.description}</span>
                  <span className="mt-0.5 text-xs italic" style={{ color: 'var(--subtle)' }}>{tone.example}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Language */}
        <div className="grid gap-2">
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>언어</span>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((language) => {
              const active = value.language === language.value
              return (
                <button
                  key={language.value}
                  type="button"
                  onClick={() => onChange({ language: language.value })}
                  className="h-9 rounded-full px-4 text-sm font-medium transition-all duration-150"
                  style={
                    active
                      ? { background: 'var(--brand)', color: '#fff', border: '1.5px solid var(--brand)', boxShadow: '0 1px 4px rgba(13,122,107,0.25)' }
                      : { background: 'var(--surface-sub)', color: 'var(--muted)', border: '1.5px solid var(--border-strong)' }
                  }
                >
                  {language.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Max lines slider */}
        <div className="grid gap-2">
          <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
            응답 길이
            <span className="ml-2 font-normal" style={{ color: 'var(--subtle)' }}>최대 {value.maxLines}줄</span>
          </span>
          <input
            type="range"
            min={3}
            max={15}
            value={value.maxLines}
            onChange={(event) => onChange({ maxLines: Number(event.target.value) })}
            className="w-full accent-teal-700"
          />
          <div className="flex justify-between text-xs" style={{ color: 'var(--subtle)' }}>
            <span>3줄 (간결)</span>
            <span>15줄 (상세)</span>
          </div>
        </div>

        {/* Preview */}
        <div
          className="rounded-xl px-4 py-3.5"
          style={{
            background: 'var(--brand-dim)',
            border: '1px solid rgba(13,122,107,0.2)',
          }}
        >
          <p
            className="mb-1.5 text-xs font-bold uppercase tracking-widest"
            style={{ color: 'var(--brand)' }}
          >
            미리보기
          </p>
          <p className="text-sm leading-6" style={{ color: 'var(--foreground)' }}>{buildPreview(value)}</p>
        </div>
      </div>

      <div
        className="mt-auto flex justify-between border-t pt-5"
        style={{ borderColor: 'var(--border)' }}
      >
        <button type="button" onClick={onPrev} className="btn-ghost">이전</button>
        <button type="button" onClick={onNext} className="btn-primary">다음</button>
      </div>
    </section>
  )
}
