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
    setStep,
    nextStep,
    prevStep,
    setPreset,
    updatePersona,
    updateTasks,
    updatePermissions,
    setRouteMode,
    updateMcps,
  } = useWizard()

  const handlePreflight = useCallback((ok: boolean) => {
    setIsPreflightOk(ok)
  }, [setIsPreflightOk])

  return (
    <div className="min-h-screen bg-stone-50 text-stone-950">
      <div className="flex min-h-screen">
        <Sidebar currentStep={currentStep} onStepClick={setStep} preflightOk={isPreflightOk} />
        <main className="flex min-w-0 flex-1 flex-col px-5 py-5 lg:px-8">
          <div className="mb-5 flex flex-col gap-3 border-b border-stone-200 pb-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-medium text-teal-700">Claude Channels</p>
              <h2 className="mt-1 text-xl font-semibold text-stone-950">나만의 비서 봇 구축</h2>
            </div>
            <PreflightBadge onResult={handlePreflight} />
          </div>

          <div className="min-h-0 flex-1 rounded-md border border-stone-200 bg-stone-50 p-1">
            <div className="h-full rounded-md bg-stone-50 p-3 lg:p-5">
              {currentStep === 1 ? (
                <Step1Preset selected={formData.preset} onSelect={setPreset} onNext={nextStep} />
              ) : null}

              {currentStep === 2 ? (
                <Step2Persona value={formData.persona} onChange={updatePersona} onNext={nextStep} onPrev={prevStep} />
              ) : null}

              {currentStep === 3 ? (
                <Step3Tasks
                  value={formData.tasks}
                  routeMode={formData.routeMode}
                  mcps={formData.mcps}
                  onChange={updateTasks}
                  onRouteModeChange={setRouteMode}
                  onMcpsChange={updateMcps}
                  onNext={nextStep}
                  onPrev={prevStep}
                />
              ) : null}

              {currentStep === 4 ? (
                <Step4Permissions
                  value={formData.permissions}
                  onChange={updatePermissions}
                  onNext={nextStep}
                  onPrev={prevStep}
                />
              ) : null}

              {currentStep === 5 ? <Step5Deploy formData={formData} preflightOk={isPreflightOk} onPrev={prevStep} /> : null}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
