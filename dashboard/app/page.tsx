'use client'

import { useCallback } from 'react'
import { PreflightBadge } from '../components/PreflightBadge'
import { Sidebar } from '../components/Sidebar'
import { Step1Preset } from '../components/steps/Step1Preset'
import { Step2Persona } from '../components/steps/Step2Persona'
import { Step3Tasks } from '../components/steps/Step3Tasks'
import { Step4Permissions } from '../components/steps/Step4Permissions'
import { Step5Deploy } from '../components/steps/Step5Deploy'
import { useWizard } from '../hooks/useWizard'

export default function Home() {
  const {
    currentStep,
    formData,
    isPreflightOk,
    setIsPreflightOk,
    mcpStatuses,
    setMcpStatuses,
    setStep,
    nextStep,
    prevStep,
    setPreset,
    updatePersona,
    updateTasks,
    updatePermissions,
    updateMcps,
  } = useWizard()

  const handlePreflight = useCallback((ok: boolean) => {
    setIsPreflightOk(ok)
  }, [setIsPreflightOk])

  return (
    <div className="min-h-screen text-stone-950" style={{ background: 'var(--background)' }}>
      <div className="flex min-h-screen">
        <Sidebar currentStep={currentStep} onStepClick={setStep} preflightOk={isPreflightOk} />
        <main className="flex min-w-0 flex-1 flex-col px-6 py-7 lg:px-10">
          {/* Header */}
          <header className="mb-6 flex flex-col gap-4 pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow">Claude Channels</p>
              <h2 className="mt-2 text-[1.7rem] font-bold tracking-tight text-stone-950" style={{ letterSpacing: '-0.025em' }}>나만의 비서 봇 구축</h2>
            </div>
            <PreflightBadge onResult={handlePreflight} />
          </header>

          {/* Content card */}
          <div
            className="min-h-0 flex-1 rounded-2xl p-6 lg:p-8"
            style={{
              background: 'var(--surface)',
              boxShadow: 'var(--shadow-md)',
              border: '1px solid var(--border)',
            }}
          >
            <div className="h-full">
              {currentStep === 1 ? (
                <Step1Preset selected={formData.preset} onSelect={setPreset} onNext={nextStep} />
              ) : null}

              {currentStep === 2 ? (
                <Step2Persona value={formData.persona} onChange={updatePersona} onNext={nextStep} onPrev={prevStep} />
              ) : null}

              {currentStep === 3 ? (
                <Step3Tasks
                  value={formData.tasks}
                  mcps={formData.mcps}
                  onChange={updateTasks}
                  onMcpsChange={updateMcps}
                  onStatusChange={setMcpStatuses}
                  onNext={nextStep}
                  onPrev={prevStep}
                />
              ) : null}

              {currentStep === 4 ? (
                <Step4Permissions
                  value={formData.permissions}
                  mcps={formData.mcps}
                  onChange={updatePermissions}
                  onNext={nextStep}
                  onPrev={prevStep}
                />
              ) : null}

              {currentStep === 5 ? <Step5Deploy formData={formData} preflightOk={isPreflightOk} mcpStatuses={mcpStatuses} onPrev={prevStep} /> : null}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
