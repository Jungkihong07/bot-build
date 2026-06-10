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
      <div className="mb-5">
        <p className="text-sm font-medium text-teal-700">2 / 5</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">페르소나</h2>
      </div>

      <div className="grid gap-5 rounded-md border border-stone-200 bg-white p-5">
        <label className="grid gap-2">
          <span className="text-sm font-medium text-stone-700">
            시그니처
            <span className="ml-2 font-normal text-stone-400">봇이 메시지를 시작할 때 쓰는 호칭</span>
          </span>
          <input
            value={value.signature}
            onChange={(event) => onChange({ signature: event.target.value })}
            className="h-11 rounded-md border border-stone-300 px-3 text-sm text-stone-950 outline-none placeholder:text-stone-400 focus:border-teal-700"
            placeholder="예: 대표님,"
          />
        </label>

        <div className="grid gap-2">
          <span className="text-sm font-medium text-stone-700">말투</span>
          <div className="grid gap-2 sm:grid-cols-3">
            {TONES.map((tone) => (
              <button
                key={tone.value}
                type="button"
                onClick={() => onChange({ tone: tone.value })}
                className={[
                  'grid gap-1 rounded-md border p-3 text-left transition-colors',
                  value.tone === tone.value
                    ? 'border-teal-700 bg-teal-50'
                    : 'border-stone-200 hover:border-stone-400',
                ].join(' ')}
              >
                <span className={`text-sm font-semibold ${value.tone === tone.value ? 'text-teal-800' : 'text-stone-800'}`}>
                  {tone.label}
                </span>
                <span className="text-xs text-stone-500">{tone.description}</span>
                <span className="mt-1 text-xs italic text-stone-400">{tone.example}</span>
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
                  'h-10 rounded-md border px-4 text-sm font-medium transition-colors',
                  value.language === language.value
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-stone-300 text-stone-700 hover:border-stone-400',
                ].join(' ')}
              >
                {language.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-2">
          <span className="text-sm font-medium text-stone-700">
            응답 길이
            <span className="ml-2 font-normal text-stone-400">최대 {value.maxLines}줄</span>
          </span>
          <input
            type="range"
            min={3}
            max={15}
            value={value.maxLines}
            onChange={(event) => onChange({ maxLines: Number(event.target.value) })}
            className="accent-teal-700"
          />
          <div className="flex justify-between text-xs text-stone-400">
            <span>3줄 (간결)</span>
            <span>15줄 (상세)</span>
          </div>
        </div>

        <div className="rounded-md border border-teal-200 bg-teal-50 px-4 py-3">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-teal-600">미리보기</p>
          <p className="text-sm text-stone-700">{buildPreview(value)}</p>
        </div>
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
