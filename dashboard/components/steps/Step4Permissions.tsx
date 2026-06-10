'use client'

import { useRef, useState, KeyboardEvent } from 'react'
import type { PermissionsForm } from '../../lib/types'

interface Step4PermissionsProps {
  value: PermissionsForm
  onChange: (value: Partial<PermissionsForm>) => void
  onNext: () => void
  onPrev: () => void
}

const FIELDS: Array<{
  key: keyof PermissionsForm
  label: string
  description: string
  placeholder: string
  accent: string
  tagStyle: string
  suggestions: string[]
}> = [
  {
    key: 'allow',
    label: '자동 OK',
    description: '승인 없이 즉시 실행 — 조회·검색·읽기 등 안전한 작업',
    placeholder: 'list_* 입력 후 Enter 또는 , 로 추가',
    accent: 'border-teal-300 bg-teal-50',
    tagStyle: 'bg-teal-100 text-teal-800',
    suggestions: ['list_*', 'search_*', 'get_*', 'read_*', 'fetch_*'],
  },
  {
    key: 'approvalRequired',
    label: '승인 필요',
    description: '실행 전 폰에서 ✅/❌ 확인 — 메일 발송·일정 생성 등',
    placeholder: 'send_email 입력 후 Enter 또는 , 로 추가',
    accent: 'border-amber-300 bg-amber-50',
    tagStyle: 'bg-amber-100 text-amber-800',
    suggestions: ['send_email', 'create_event', 'update_event', 'create_draft', 'add_attendee'],
  },
  {
    key: 'deny',
    label: '금지',
    description: '절대 실행 불가 — 삭제·취소 등 되돌릴 수 없는 작업',
    placeholder: 'delete_* 입력 후 Enter 또는 , 로 추가',
    accent: 'border-rose-300 bg-rose-50',
    tagStyle: 'bg-rose-100 text-rose-800',
    suggestions: ['delete_*', 'trash_email', 'delete_event', 'cancel_meeting'],
  },
]

interface TagInputProps {
  id: string
  label: string
  tags: string[]
  placeholder: string
  suggestions: string[]
  accent: string
  tagStyle: string
  onChange: (tags: string[]) => void
}

function TagInput({ id, label, tags, placeholder, suggestions, accent, tagStyle, onChange }: TagInputProps) {
  const [inputValue, setInputValue] = useState('')
  const ref = useRef<HTMLInputElement>(null)

  function commit(raw: string) {
    const trimmed = raw.trim()
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed])
    }
    setInputValue('')
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      commit(inputValue)
    } else if (e.key === 'Backspace' && inputValue === '' && tags.length > 0) {
      onChange(tags.slice(0, -1))
    }
  }

  function handleChange(raw: string) {
    if (raw.includes(',')) {
      const parts = raw.split(',')
      parts.slice(0, -1).forEach((p) => commit(p))
      setInputValue(parts[parts.length - 1] ?? '')
    } else {
      setInputValue(raw)
    }
  }

  const unusedSuggestions = suggestions.filter((s) => !tags.includes(s))

  return (
    <div className="grid gap-2">
      {unusedSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {unusedSuggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChange([...tags, s])}
              className="h-6 rounded border border-dashed border-stone-300 px-2 text-xs text-stone-500 hover:border-stone-500 hover:text-stone-700"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
      <div
        className={`flex min-h-[3rem] cursor-text flex-wrap items-center gap-1.5 rounded-md border p-2 ${accent}`}
        onClick={() => ref.current?.focus()}
      >
        {tags.map((tag) => (
          <span key={tag} className={`flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${tagStyle}`}>
            {tag}
            <button
              type="button"
              aria-label={`${tag} 삭제`}
              onClick={(e) => {
                e.stopPropagation()
                onChange(tags.filter((t) => t !== tag))
              }}
              className="leading-none opacity-60 hover:opacity-100"
            >
              ×
            </button>
          </span>
        ))}
        <input
          ref={ref}
          id={id}
          aria-label={label}
          value={inputValue}
          placeholder={tags.length === 0 ? placeholder : ''}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => { if (inputValue.trim()) commit(inputValue) }}
          className="min-w-[8rem] flex-1 bg-transparent text-sm text-stone-950 outline-none placeholder:text-stone-400"
        />
      </div>
    </div>
  )
}

export function Step4Permissions({ value, onChange, onNext, onPrev }: Step4PermissionsProps) {
  return (
    <section className="flex h-full flex-col">
      <div className="mb-5">
        <p className="text-sm font-medium text-teal-700">4 / 5</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">권한</h2>
      </div>

      <div className="grid gap-4">
        {FIELDS.map((field) => (
          <div key={field.key} className={`grid gap-2 rounded-md border p-4 ${field.accent}`}>
            <div>
              <label htmlFor={`perm-${field.key}`} className="text-sm font-semibold text-stone-800">
                {field.label}
              </label>
              <p className="mt-0.5 text-xs text-stone-500">{field.description}</p>
            </div>
            <TagInput
              id={`perm-${field.key}`}
              label={field.label}
              tags={value[field.key]}
              placeholder={field.placeholder}
              suggestions={field.suggestions}
              accent="border-white bg-white"
              tagStyle={field.tagStyle}
              onChange={(tags) => onChange({ [field.key]: tags })}
            />
          </div>
        ))}
      </div>

      <div className="mt-auto flex justify-between border-t border-stone-200 pt-4">
        <button
          type="button"
          onClick={onPrev}
          className="h-10 rounded-md border border-stone-300 px-5 text-sm font-semibold text-stone-700"
        >
          이전
        </button>
        <button
          type="button"
          onClick={onNext}
          className="h-10 rounded-md bg-teal-700 px-5 text-sm font-semibold text-white"
        >
          검증으로
        </button>
      </div>
    </section>
  )
}
