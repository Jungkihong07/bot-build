'use client'

import type { PersonaForm, PersonaLanguage, PersonaTone } from '../../lib/types'

interface Step2PersonaProps {
  value: PersonaForm
  onChange: (value: Partial<PersonaForm>) => void
  onNext: () => void
  onPrev: () => void
}

const TONES: Array<{ value: PersonaTone; label: string }> = [
  { value: 'subordinate', label: '보고형' },
  { value: 'friendly', label: '친근형' },
  { value: 'formal', label: '격식형' },
]

const LANGUAGES: Array<{ value: PersonaLanguage; label: string }> = [
  { value: 'ko', label: '한국어' },
  { value: 'en', label: '영어' },
  { value: 'mixed', label: '혼용' },
]

export function Step2Persona({ value, onChange, onNext, onPrev }: Step2PersonaProps) {
  return (
    <section className="flex h-full flex-col">
      <div className="mb-5">
        <p className="text-sm font-medium text-teal-700">2 / 5</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">페르소나</h2>
      </div>

      <div className="grid gap-5 rounded-md border border-stone-200 bg-white p-5">
        <label className="grid gap-2">
          <span className="text-sm font-medium text-stone-700">시그니처</span>
          <input
            value={value.signature}
            onChange={(event) => onChange({ signature: event.target.value })}
            className="h-11 rounded-md border border-stone-300 px-3 text-sm text-stone-950 outline-none focus:border-teal-700"
            placeholder="대표님,"
          />
        </label>

        <div className="grid gap-2">
          <span className="text-sm font-medium text-stone-700">말투</span>
          <div className="flex flex-wrap gap-2">
            {TONES.map((tone) => (
              <button
                key={tone.value}
                type="button"
                onClick={() => onChange({ tone: tone.value })}
                className={[
                  'h-10 rounded-md border px-4 text-sm font-medium',
                  value.tone === tone.value ? 'border-teal-700 bg-teal-700 text-white' : 'border-stone-300 text-stone-700',
                ].join(' ')}
              >
                {tone.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2">
          <span className="text-sm font-medium text-stone-700">언어</span>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((language) => (
              <button
                key={language.value}
                type="button"
                onClick={() => onChange({ language: language.value })}
                className={[
                  'h-10 rounded-md border px-4 text-sm font-medium',
                  value.language === language.value ? 'border-teal-700 bg-teal-700 text-white' : 'border-stone-300 text-stone-700',
                ].join(' ')}
              >
                {language.label}
              </button>
            ))}
          </div>
        </div>

        <label className="grid gap-2">
          <span className="text-sm font-medium text-stone-700">응답 길이: {value.maxLines}줄</span>
          <input
            type="range"
            min={3}
            max={15}
            value={value.maxLines}
            onChange={(event) => onChange({ maxLines: Number(event.target.value) })}
            className="accent-teal-700"
          />
        </label>
      </div>

      <div className="mt-auto flex justify-between border-t border-stone-200 pt-4">
        <button type="button" onClick={onPrev} className="h-10 rounded-md border border-stone-300 px-5 text-sm font-semibold text-stone-700">
          이전
        </button>
        <button type="button" onClick={onNext} className="h-10 rounded-md bg-teal-700 px-5 text-sm font-semibold text-white">
          다음
        </button>
      </div>
    </section>
  )
}
