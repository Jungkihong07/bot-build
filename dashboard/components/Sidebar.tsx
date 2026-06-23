'use client'

import type { WizardStep } from '../lib/types'

const STEPS: Array<{ step: WizardStep; label: string }> = [
  { step: 1, label: '프리셋' },
  { step: 2, label: '페르소나' },
  { step: 3, label: '업무' },
  { step: 4, label: '권한' },
  { step: 5, label: '검증' },
]

interface SidebarProps {
  currentStep: WizardStep
  onStepClick: (step: WizardStep) => void
  preflightOk: boolean
}

export function Sidebar({ currentStep, onStepClick, preflightOk }: SidebarProps) {
  return (
    <aside
      className="flex min-h-screen w-64 shrink-0 flex-col px-3 py-6"
      style={{ background: 'var(--ink)', color: 'var(--ink-fg)' }}
    >
      {/* Brand mark */}
      <div className="mb-9 px-3">
        <p
          className="text-mono text-[11px] font-semibold uppercase"
          style={{ color: 'var(--brand)', letterSpacing: '0.22em' }}
        >
          Bot Build
        </p>
        <h1
          className="mt-1.5 text-[17px] font-semibold tracking-tight"
          style={{ color: 'var(--ink-fg)' }}
        >
          비서 봇 설계
        </h1>
      </div>

      {/* Step nav — LED spine */}
      <nav className="relative flex flex-col" aria-label="위저드 단계">
        {STEPS.map(({ step, label }, index) => {
          const active = currentStep === step
          const complete = currentStep > step
          const isLast = index === STEPS.length - 1

          return (
            <div key={step} className="relative">
              {/* Connecting spine */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className="absolute w-px"
                  style={{
                    left: '1.5rem',
                    top: '2.75rem',
                    bottom: '-0.5rem',
                    background: complete ? 'var(--brand)' : 'var(--ink-line)',
                    opacity: complete ? 0.55 : 1,
                  }}
                />
              )}

              <button
                type="button"
                aria-label={`${step} ${label}`}
                aria-current={active ? 'step' : undefined}
                onClick={() => onStepClick(step)}
                className="group relative z-10 mb-1 flex w-full items-center gap-3 rounded-lg py-2 pl-2 pr-3 text-left transition-colors duration-150"
                style={{ background: active ? 'var(--ink-2)' : 'transparent' }}
                onMouseEnter={(e) => {
                  if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'
                }}
                onMouseLeave={(e) => {
                  if (!active) e.currentTarget.style.background = 'transparent'
                }}
              >
                {/* active edge bar */}
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full transition-opacity duration-150"
                  style={{ background: 'var(--brand)', opacity: active ? 1 : 0 }}
                />

                {/* Keycap index */}
                <span
                  className="keycap h-8 w-8 shrink-0 text-[13px]"
                  style={
                    active
                      ? { background: 'var(--brand)', color: '#fff', border: '1px solid var(--brand)', boxShadow: '0 0 0 3px var(--brand-glow)' }
                      : complete
                      ? { background: 'var(--brand-soft)', color: 'var(--brand-light)', border: '1px solid var(--brand-soft-bd)' }
                      : { background: 'var(--ink-2)', color: 'var(--ink-muted)', border: '1px solid var(--ink-line)' }
                  }
                >
                  {complete ? (
                    <svg width="13" height="13" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                      <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    step
                  )}
                </span>

                <span
                  className="text-sm font-medium"
                  style={{ color: active ? 'var(--ink-fg)' : complete ? 'var(--ink-fg-2)' : 'var(--ink-muted)' }}
                >
                  {label}
                </span>
              </button>
            </div>
          )
        })}
      </nav>

      {/* Pre-flight status readout */}
      <div
        className="mt-auto rounded-xl px-3.5 py-3"
        style={{ background: 'var(--ink-2)', border: '1px solid var(--ink-line)' }}
      >
        <div className="flex items-center justify-between">
          <p
            className="text-mono text-[10px] font-semibold uppercase"
            style={{ color: 'var(--ink-faint)', letterSpacing: '0.18em' }}
          >
            Pre-flight
          </p>
          <span className={preflightOk ? 'led led-on' : 'led led-off'} aria-hidden="true" />
        </div>
        <p
          className="mt-1.5 text-sm font-semibold"
          style={{ color: preflightOk ? 'var(--brand-light)' : 'var(--warn-light)' }}
        >
          {preflightOk ? '통과' : '확인 필요'}
        </p>
      </div>
    </aside>
  )
}
