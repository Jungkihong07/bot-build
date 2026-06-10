'use client'

import { useState } from 'react'
import type { RouteMode, TasksForm } from '../../lib/types'

interface Step3TasksProps {
  value: TasksForm
  routeMode: RouteMode
  mcps: string[]
  onChange: (value: Partial<TasksForm>) => void
  onRouteModeChange: (routeMode: RouteMode) => void
  onMcpsChange: (mcps: string[]) => void
  onNext: () => void
  onPrev: () => void
}

const FIELDS: Array<{ key: keyof TasksForm; label: string; placeholder: string; hint: string }> = [
  {
    key: 'daily',
    label: '매일',
    placeholder: '예: 오전 7시 일정 + 메일 통합 브리핑',
    hint: '매일 자동으로 실행할 정기 보고 업무를 입력하세요.',
  },
  {
    key: 'weekly',
    label: '매주',
    placeholder: '예: 매주 월요일 지난주 회의 요약 및 미답신 메일 정리',
    hint: '주 1회 실행할 정기 리포트 업무를 입력하세요.',
  },
  {
    key: 'instant',
    label: '즉시 알림',
    placeholder: '예: VIP 발신자 메일 도착 시 즉시 알림',
    hint: '특정 조건 발생 시 실시간으로 알릴 내용을 입력하세요.',
  },
]

const ROUTE_OPTIONS: Array<{ id: RouteMode; label: string; description: string }> = [
  {
    id: 'dm',
    label: 'DM 통합',
    description: '한 사람과의 DM에 브리핑, 알림, 질의응답을 모두 모읍니다.',
  },
  {
    id: 'channels',
    label: '채널 분리',
    description: '브리핑, 긴급 알림, 주간 요약을 업무별 Discord 채널로 나눕니다.',
  },
]

const COMMON_MCPS: Array<{ id: string; label: string }> = [
  { id: 'gmail', label: 'Gmail' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'notion', label: 'Notion' },
  { id: 'meta-ads', label: 'Meta Ads' },
  { id: 'google-ads', label: 'Google Ads' },
  { id: 'google-sheets', label: 'Sheets' },
  { id: 'firecrawl', label: 'Firecrawl' },
  { id: 'buffer', label: 'Buffer' },
  { id: 'ga4', label: 'GA4' },
]

function parseMcps(value: string): string[] {
  return value.split(',').map((item) => item.trim()).filter(Boolean)
}

export function Step3Tasks({
  value,
  routeMode,
  mcps,
  onChange,
  onRouteModeChange,
  onMcpsChange,
  onNext,
  onPrev,
}: Step3TasksProps) {
  const [mcpInput, setMcpInput] = useState(mcps.join(', '))

  function toggleMcp(id: string) {
    const next = mcps.includes(id) ? mcps.filter((m) => m !== id) : [...mcps, id]
    onMcpsChange(next)
    setMcpInput(next.join(', '))
  }

  return (
    <section className="flex h-full flex-col">
      <div className="mb-5">
        <p className="text-sm font-medium text-teal-700">3 / 5</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">업무</h2>
      </div>

      <div className="grid gap-4 rounded-md border border-stone-200 bg-white p-5">
        {FIELDS.map((field) => (
          <label key={field.key} className="grid gap-1">
            <span className="text-sm font-medium text-stone-700">{field.label}</span>
            <span className="text-xs text-stone-400">{field.hint}</span>
            <textarea
              rows={2}
              value={value[field.key]}
              placeholder={field.placeholder}
              onChange={(event) => onChange({ [field.key]: event.target.value })}
              className="mt-1 resize-none rounded-md border border-stone-300 px-3 py-2 text-sm leading-6 text-stone-950 outline-none placeholder:text-stone-400 focus:border-teal-700"
            />
          </label>
        ))}

        <div className="grid gap-4 border-t border-stone-200 pt-4 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <div>
            <span className="text-sm font-medium text-stone-700">라우팅</span>
            <div className="mt-2 grid grid-cols-2 rounded-md border border-stone-300 p-1">
              {ROUTE_OPTIONS.map((option) => (
                <div key={option.id} className="group relative min-w-0">
                  <button
                    type="button"
                    aria-describedby={`route-tooltip-${option.id}`}
                    onClick={() => onRouteModeChange(option.id)}
                    className={`h-9 w-full rounded text-sm font-semibold ${
                      routeMode === option.id ? 'bg-teal-700 text-white' : 'text-stone-600'
                    }`}
                  >
                    {option.label}
                  </button>
                  <span
                    id={`route-tooltip-${option.id}`}
                    role="tooltip"
                    className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-60 -translate-x-1/2 rounded-md border border-stone-200 bg-stone-950 px-3 py-2 text-center text-xs leading-5 text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                  >
                    {option.description}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-2">
            <label htmlFor="mcp-input" className="text-sm font-medium text-stone-700">필요 MCP</label>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_MCPS.map((mcp) => (
                <button
                  key={mcp.id}
                  type="button"
                  onClick={() => toggleMcp(mcp.id)}
                  className={[
                    'h-7 rounded-full border px-3 text-xs font-medium transition-colors',
                    mcps.includes(mcp.id)
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-stone-300 text-stone-600 hover:border-stone-400',
                  ].join(' ')}
                >
                  {mcp.label}
                </button>
              ))}
            </div>
            <input
              id="mcp-input"
              value={mcpInput}
              placeholder="직접 입력 (쉼표로 구분)"
              onChange={(event) => {
                setMcpInput(event.target.value)
                onMcpsChange(parseMcps(event.target.value))
              }}
              className="h-9 rounded-md border border-stone-300 px-3 text-sm text-stone-950 outline-none placeholder:text-stone-400 focus:border-teal-700"
            />
          </div>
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
