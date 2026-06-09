'use client'

import { useState } from 'react'
import type { PermissionsForm } from '../../lib/types'

interface Step4PermissionsProps {
  value: PermissionsForm
  onChange: (value: Partial<PermissionsForm>) => void
  onNext: () => void
  onPrev: () => void
}

const FIELDS: Array<{ key: keyof PermissionsForm; label: string; accent: string }> = [
  { key: 'allow', label: '자동 OK', accent: 'border-teal-300 bg-teal-50' },
  { key: 'approvalRequired', label: '승인 필요', accent: 'border-amber-300 bg-amber-50' },
  { key: 'deny', label: '금지', accent: 'border-rose-300 bg-rose-50' },
]

function parseList(value: string): string[] {
  return value.split(',').map((item) => item.trim()).filter(Boolean)
}

export function Step4Permissions({ value, onChange, onNext, onPrev }: Step4PermissionsProps) {
  const [inputs, setInputs] = useState<Record<keyof PermissionsForm, string>>({
    allow: value.allow.join(', '),
    approvalRequired: value.approvalRequired.join(', '),
    deny: value.deny.join(', '),
  })

  function updateField(key: keyof PermissionsForm, nextValue: string) {
    setInputs((current) => ({ ...current, [key]: nextValue }))
    onChange({ [key]: parseList(nextValue) })
  }

  return (
    <section className="flex h-full flex-col">
      <div className="mb-5">
        <p className="text-sm font-medium text-teal-700">4 / 5</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">권한</h2>
      </div>

      <div className="grid gap-4">
        {FIELDS.map((field) => (
          <label key={field.key} className={`grid gap-2 rounded-md border p-4 ${field.accent}`}>
            <span className="text-sm font-semibold text-stone-800">{field.label}</span>
            <textarea
              rows={3}
              value={inputs[field.key]}
              onChange={(event) => updateField(field.key, event.target.value)}
              className="resize-none rounded-md border border-white bg-white px-3 py-2 text-sm leading-6 text-stone-950 outline-none focus:border-teal-700"
            />
          </label>
        ))}
      </div>

      <div className="mt-auto flex justify-between border-t border-stone-200 pt-4">
        <button type="button" onClick={onPrev} className="h-10 rounded-md border border-stone-300 px-5 text-sm font-semibold text-stone-700">
          이전
        </button>
        <button type="button" onClick={onNext} className="h-10 rounded-md bg-teal-700 px-5 text-sm font-semibold text-white">
          검증으로
        </button>
      </div>
    </section>
  )
}
