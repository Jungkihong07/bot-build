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
    <aside className="flex min-h-screen w-60 shrink-0 flex-col border-r border-stone-200 bg-white px-4 py-5">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">Bot Build</p>
        <h1 className="mt-1 text-lg font-semibold text-stone-950">비서 봇 설계</h1>
      </div>

      <nav className="space-y-1" aria-label="위저드 단계">
        {STEPS.map(({ step, label }) => {
          const active = currentStep === step
          const complete = currentStep > step

          return (
            <button
              key={step}
              type="button"
              aria-label={`${step} ${label}`}
              aria-current={active ? 'step' : undefined}
              onClick={() => onStepClick(step)}
              className={[
                'flex h-11 w-full items-center gap-3 rounded-md px-3 text-left text-sm transition',
                active
                  ? 'bg-teal-700 text-white'
                  : complete
                    ? 'text-teal-800 hover:bg-teal-50'
                    : 'text-stone-600 hover:bg-stone-100',
              ].join(' ')}
            >
              <span
                className={[
                  'grid h-6 w-6 shrink-0 place-items-center rounded-full border text-xs font-semibold',
                  active
                    ? 'border-white/70 bg-white text-teal-700'
                    : complete
                      ? 'border-teal-200 bg-teal-50 text-teal-800'
                      : 'border-stone-300 bg-white text-stone-600',
                ].join(' ')}
              >
                {step}
              </span>
              <span>{label}</span>
            </button>
          )
        })}
      </nav>

      <div className="mt-auto rounded-md border border-stone-200 bg-stone-50 p-3">
        <p className="text-xs font-medium text-stone-500">Pre-flight</p>
        <p className={preflightOk ? 'mt-1 text-sm font-semibold text-teal-800' : 'mt-1 text-sm font-semibold text-amber-700'}>
          {preflightOk ? '통과' : '확인 필요'}
        </p>
      </div>
    </aside>
  )
}
