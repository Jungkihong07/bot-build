'use client'

import { useEffect } from 'react'
import type { TasksForm } from '../../lib/types'
import { recommendMcpsFromTasks } from '../../lib/mcpRecommend'

interface Step3TasksProps {
  value: TasksForm
  mcps: string[]
  onChange: (value: Partial<TasksForm>) => void
  onMcpsChange: (mcps: string[]) => void
  onNext: () => void
  onPrev: () => void
}

const FIELDS: Array<{ key: keyof TasksForm; label: string; placeholder: string; hint: string }> = [
  {
    key: 'daily',
    label: '매일',
    placeholder: '예: 매일 아침 오늘 일정과 새 메일을 통합 브리핑',
    hint: '매일 자동으로 실행할 정기 업무를 적어주세요.',
  },
  {
    key: 'weekly',
    label: '매주',
    placeholder: '예: 다음 주 일정 미리보기와 지난주 놓친 메일 정리',
    hint: '주 1회 실행할 정기 업무를 적어주세요.',
  },
  {
    key: 'instant',
    label: '즉시 알림',
    placeholder: '예: 중요한 메일이 도착하면 즉시 알림',
    hint: '특정 조건이 생기면 바로 알릴 내용을 적어주세요.',
  },
]

const MCP_LABELS: Record<string, string> = {
  gmail: 'Gmail',
  calendar: 'Calendar',
  notion: 'Notion',
  firecrawl: 'Firecrawl',
  'google-sheets': 'Sheets',
  buffer: 'Buffer',
  ga4: 'GA4',
  'meta-ads': 'Meta Ads',
  'google-ads': 'Google Ads',
  'youtube-data': 'YouTube',
  figma: 'Figma',
}

export function Step3Tasks({ value, mcps, onChange, onMcpsChange, onNext, onPrev }: Step3TasksProps) {
  // MCPs are auto-recommended from the task text — the user never picks them manually.
  useEffect(() => {
    const auto = recommendMcpsFromTasks(value)
    if (auto.join(',') !== mcps.join(',')) onMcpsChange(auto)
  }, [value, mcps, onMcpsChange])

  return (
    <section className="flex h-full flex-col">
      <div className="mb-6">
        <p className="eyebrow">3 / 5</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-950" style={{ letterSpacing: '-0.02em' }}>업무</h2>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--muted)' }}>봇이 대신해 줄 업무를 적으면, 필요한 MCP를 자동으로 골라드립니다.</p>
      </div>

      <div
        className="grid gap-5 rounded-xl p-5"
        style={{
          background: 'var(--surface)',
          border: '1px solid var(--border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {FIELDS.map((field) => (
          <label key={field.key} className="grid gap-1.5">
            <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>{field.label}</span>
            <span className="text-xs" style={{ color: 'var(--subtle)' }}>{field.hint}</span>
            <textarea
              rows={2}
              aria-label={field.label}
              value={value[field.key]}
              placeholder={field.placeholder}
              onChange={(event) => onChange({ [field.key]: event.target.value })}
              className="field-input mt-0.5 resize-none px-3 py-2.5 leading-6"
            />
          </label>
        ))}

        {/* Auto-detected MCP section */}
        <div
          className="rounded-xl p-4"
          style={{
            background: 'var(--surface-sub)',
            border: '1px solid var(--border)',
          }}
        >
          <p className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>자동 감지된 MCP</p>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--subtle)' }}>
            업무 내용에서 필요한 연동을 자동으로 추천합니다. 다음 단계에서 권한도 자동으로 채워집니다.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5" aria-live="polite">
            {mcps.length === 0 ? (
              <span className="text-xs" style={{ color: 'var(--subtle)' }}>업무를 입력하면 여기에 표시됩니다.</span>
            ) : (
              mcps.map((mcp) => (
                <span
                  key={mcp}
                  className="rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    background: 'var(--brand)',
                    color: '#fff',
                    boxShadow: '0 1px 3px rgba(13,122,107,0.2)',
                  }}
                >
                  {MCP_LABELS[mcp] ?? mcp}
                </span>
              ))
            )}
          </div>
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
