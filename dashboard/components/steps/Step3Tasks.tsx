'use client'

import { useEffect } from 'react'
import type { TasksForm } from '../../lib/types'
import { recommendMcpsFromTasks } from '../../lib/mcpRecommend'
import { WEEKDAY_LABELS, describeInstantInterval } from '../../lib/schedule'
import { McpConnect } from '../McpConnect'
import type { McpConnectionStatus } from '../../lib/mcpStatus'

const INSTANT_INTERVAL_OPTIONS: Array<{ minutes: number; label: string }> = [
  { minutes: 15, label: '15분마다' },
  { minutes: 30, label: '30분마다' },
  { minutes: 60, label: '1시간마다' },
  { minutes: 120, label: '2시간마다' },
  { minutes: 360, label: '6시간마다' },
]

function ClockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

interface Step3TasksProps {
  value: TasksForm
  mcps: string[]
  onChange: (value: Partial<TasksForm>) => void
  onMcpsChange: (mcps: string[]) => void
  onStatusChange?: (statuses: McpConnectionStatus[]) => void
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

export function Step3Tasks({ value, mcps, onChange, onMcpsChange, onStatusChange, onNext, onPrev }: Step3TasksProps) {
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
          <div key={field.key} className="grid gap-1.5">
            <label className="grid gap-1.5">
              <span className="text-sm font-semibold" style={{ color: 'var(--foreground)' }}>{field.label}</span>
              <span className="text-xs" style={{ color: 'var(--subtle)' }}>{field.hint}</span>
              <textarea
                rows={2}
                aria-label={field.label}
                value={value[field.key] as string}
                placeholder={field.placeholder}
                onChange={(event) => onChange({ [field.key]: event.target.value })}
                className="field-input mt-0.5 resize-none px-3 py-2.5 leading-6"
              />
            </label>

            {field.key === 'daily' && (
              <div className="sched">
                <span className="sched-label"><ClockIcon /> 실행 시점</span>
                <input
                  type="time"
                  aria-label="매일 실행 시각"
                  value={value.dailyTime ?? '07:00'}
                  onChange={(event) => onChange({ dailyTime: event.target.value })}
                  className="sched-input"
                />
                <span className="sched-summary">매일 {value.dailyTime ?? '07:00'}</span>
              </div>
            )}

            {field.key === 'weekly' && (
              <div className="sched">
                <span className="sched-label"><ClockIcon /> 실행 시점</span>
                <select
                  aria-label="매주 실행 요일"
                  value={value.weeklyDay ?? 1}
                  onChange={(event) => onChange({ weeklyDay: Number(event.target.value) })}
                  className="sched-select"
                >
                  {Object.entries(WEEKDAY_LABELS).map(([day, label]) => (
                    <option key={day} value={day}>{label}</option>
                  ))}
                </select>
                <input
                  type="time"
                  aria-label="매주 실행 시각"
                  value={value.weeklyTime ?? '07:00'}
                  onChange={(event) => onChange({ weeklyTime: event.target.value })}
                  className="sched-input"
                />
                <span className="sched-summary">
                  매주 {WEEKDAY_LABELS[value.weeklyDay ?? 1]} {value.weeklyTime ?? '07:00'}
                </span>
              </div>
            )}

            {field.key === 'instant' && (
              <div className="sched">
                <span className="sched-label"><ClockIcon /> 확인 주기</span>
                <select
                  aria-label="즉시 알림 확인 주기"
                  value={value.instantIntervalMinutes ?? 60}
                  onChange={(event) => onChange({ instantIntervalMinutes: Number(event.target.value) })}
                  className="sched-select"
                >
                  {INSTANT_INTERVAL_OPTIONS.map((opt) => (
                    <option key={opt.minutes} value={opt.minutes}>{opt.label}</option>
                  ))}
                </select>
                <span className="sched-summary">{describeInstantInterval(value.instantIntervalMinutes)} 확인</span>
                <span className="sched-note">cron 폴링이라 &lsquo;즉시&rsquo;도 이 주기로 확인합니다.</span>
              </div>
            )}
          </div>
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
            감지 즉시 자동 등록되고, 키 입력 또는 안내로 연결을 마칩니다.
          </p>
          <div className="mt-3">
            <McpConnect mcps={mcps} mode="full" onStatusChange={onStatusChange} />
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
