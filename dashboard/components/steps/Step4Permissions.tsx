'use client'

import { useEffect, useRef, useState, KeyboardEvent } from 'react'
import type { PermissionsForm } from '../../lib/types'
import { MCP_PERMISSION_RECOMMENDATIONS, isToolPattern, recommendPermissions, unknownMcps } from '../../lib/mcpPermissions'
import { unique } from '../../lib/array'

interface Step4PermissionsProps {
  value: PermissionsForm
  mcps: string[]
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
  tagStyle: React.CSSProperties
  headerStyle: React.CSSProperties
}> = [
  {
    key: 'allow',
    label: '자동 OK',
    description: '승인 없이 즉시 실행 — 조회·검색·읽기 등 안전한 작업',
    placeholder: '예: mcp__gmail__list_* — Enter 또는 , 로 추가',
    accent: 'border-teal-200',
    tagStyle: { background: 'var(--brand-dim)', color: 'var(--brand-text)' },
    headerStyle: { background: 'rgba(13,122,107,0.06)', borderBottom: '1px solid rgba(13,122,107,0.15)' },
  },
  {
    key: 'approvalRequired',
    label: '승인 필요',
    description: '실행 전 폰에서 ✅/❌ 확인 — 메일 발송·일정 생성 등',
    placeholder: '예: mcp__gmail__send_* — Enter 또는 , 로 추가',
    accent: 'border-amber-200',
    tagStyle: { background: '#fef3c7', color: '#92400e' },
    headerStyle: { background: 'rgba(245,158,11,0.06)', borderBottom: '1px solid rgba(245,158,11,0.15)' },
  },
  {
    key: 'deny',
    label: '금지',
    description: '절대 실행 불가 — 삭제·취소 등 되돌릴 수 없는 작업',
    placeholder: '예: mcp__gmail__delete_* — Enter 또는 , 로 추가',
    accent: 'border-rose-200',
    tagStyle: { background: '#fee2e2', color: '#9f1239' },
    headerStyle: { background: 'rgba(244,63,94,0.05)', borderBottom: '1px solid rgba(244,63,94,0.12)' },
  },
]

interface TagInputProps {
  id: string
  label: string
  tags: string[]
  placeholder: string
  suggestions: string[]
  tagStyle: React.CSSProperties
  onChange: (tags: string[]) => void
}

function TagInput({ id, label, tags, placeholder, suggestions, tagStyle, onChange }: TagInputProps) {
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
              className="h-6 rounded-full border border-dashed px-2.5 text-xs transition-colors duration-100"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--muted)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--brand)'
                e.currentTarget.style.color = 'var(--brand-text)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border-strong)'
                e.currentTarget.style.color = 'var(--muted)'
              }}
            >
              + {s}
            </button>
          ))}
        </div>
      )}
      <div
        className="flex min-h-[3rem] cursor-text flex-wrap items-center gap-1.5 rounded-lg border p-2"
        style={{ background: 'var(--surface)', borderColor: 'var(--border-strong)' }}
        onClick={() => ref.current?.focus()}
      >
        {tags.map((tag) => {
          const valid = isToolPattern(tag)
          return (
            <span
              key={tag}
              title={valid ? undefined : '유효한 도구 패턴이 아니어서 settings.json에 적용되지 않고 무시됩니다 (예: mcp__gmail__send_*)'}
              className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                valid ? '' : 'line-through decoration-rose-400'
              }`}
              style={valid ? tagStyle : { background: 'var(--surface-sub)', color: 'var(--subtle)', outline: '1px solid rgba(244,63,94,0.3)' }}
            >
              {valid ? null : <span aria-hidden className="no-underline">⚠</span>}
              {tag}
              <button
                type="button"
                aria-label={`${tag} 삭제`}
                onClick={(e) => {
                  e.stopPropagation()
                  onChange(tags.filter((t) => t !== tag))
                }}
                className="ml-0.5 leading-none opacity-50 hover:opacity-100 transition-opacity"
              >
                ×
              </button>
            </span>
          )
        })}
        <input
          ref={ref}
          id={id}
          aria-label={label}
          value={inputValue}
          placeholder={tags.length === 0 ? placeholder : ''}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={() => { if (inputValue.trim()) commit(inputValue) }}
          className="min-w-[8rem] flex-1 bg-transparent text-sm outline-none"
          style={{ color: 'var(--foreground)' }}
        />
      </div>
    </div>
  )
}

export function Step4Permissions({ value, mcps, onChange, onNext, onPrev }: Step4PermissionsProps) {
  const recommendedMcps = mcps.filter((mcp) => MCP_PERMISSION_RECOMMENDATIONS[mcp])
  const missing = unknownMcps(mcps)
  const hasRecommendations = recommendedMcps.length > 0

  const rec = recommendPermissions(mcps)
  const suggestionsByField: Record<keyof PermissionsForm, string[]> = {
    allow: rec.allow,
    approvalRequired: rec.approvalRequired,
    deny: rec.deny,
  }

  const isEmpty = value.allow.length === 0 && value.approvalRequired.length === 0 && value.deny.length === 0
  useEffect(() => {
    if (isEmpty && (rec.allow.length || rec.approvalRequired.length || rec.deny.length)) {
      onChange({ allow: rec.allow, approvalRequired: rec.approvalRequired, deny: rec.deny })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEmpty, mcps.join(',')])

  function applyRecommendations() {
    const rec = recommendPermissions(mcps)
    onChange({
      allow: unique([...value.allow, ...rec.allow]),
      approvalRequired: unique([...value.approvalRequired, ...rec.approvalRequired]),
      deny: unique([...value.deny, ...rec.deny]),
    })
  }

  return (
    <section className="flex h-full flex-col">
      <div className="mb-6">
        <p className="eyebrow">4 / 5</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-950" style={{ letterSpacing: '-0.02em' }}>권한</h2>
      </div>

      {/* Recommendation banner */}
      <div
        className="mb-5 rounded-xl p-4"
        style={{
          background: 'var(--brand-dim)',
          border: '1px solid rgba(13,122,107,0.25)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>MCP 기반 추천 권한</p>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--muted)' }}>
              업무 단계에서 선택한 MCP에 맞는 실제 도구 패턴을 한 번에 채웁니다. 적용 후 자유롭게 편집할 수 있어요.
            </p>
          </div>
          <button
            type="button"
            onClick={applyRecommendations}
            disabled={!hasRecommendations}
            className="btn-primary h-8 shrink-0 px-3 text-xs"
          >
            추천 권한 적용
          </button>
        </div>

        {hasRecommendations ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {recommendedMcps.map((mcp) => (
              <span
                key={mcp}
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{ background: 'var(--brand)', color: '#fff' }}
              >
                {mcp}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs" style={{ color: 'var(--muted)' }}>업무 단계에서 MCP를 선택하면 추천 권한을 사용할 수 있습니다.</p>
        )}

        {missing.length > 0 && (
          <p className="mt-1.5 text-xs" style={{ color: 'var(--subtle)' }}>추천 없음(직접 설정): {missing.join(', ')}</p>
        )}
      </div>

      {/* Permission fields */}
      <div className="grid gap-3">
        {FIELDS.map((field) => (
          <div
            key={field.key}
            className={`grid gap-0 overflow-hidden rounded-xl border ${field.accent}`}
          >
            {/* Field header */}
            <div className="flex items-start justify-between gap-2 px-4 py-3" style={field.headerStyle}>
              <label htmlFor={`perm-${field.key}`} className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>
                {field.label}
              </label>
              <p className="text-xs text-right" style={{ color: 'var(--muted)', maxWidth: '60%' }}>{field.description}</p>
            </div>
            {/* Tag input area */}
            <div className="px-4 py-3">
              <TagInput
                id={`perm-${field.key}`}
                label={field.label}
                tags={value[field.key]}
                placeholder={field.placeholder}
                suggestions={suggestionsByField[field.key]}
                tagStyle={field.tagStyle}
                onChange={(tags) => onChange({ [field.key]: tags })}
              />
            </div>
          </div>
        ))}
      </div>

      <div
        className="mt-auto flex justify-between border-t pt-5"
        style={{ borderColor: 'var(--border)' }}
      >
        <button type="button" onClick={onPrev} className="btn-ghost">이전</button>
        <button type="button" onClick={onNext} className="btn-primary">검증으로</button>
      </div>
    </section>
  )
}
