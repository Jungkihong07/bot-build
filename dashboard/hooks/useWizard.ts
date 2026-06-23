'use client'

import { useState } from 'react'
import { getPreset } from '../lib/presets'
import type {
  PermissionsForm,
  PersonaForm,
  PresetId,
  RouteMode,
  TasksForm,
  WizardFormData,
  WizardStep,
} from '../lib/types'
import { defaultWizardFormData } from '../lib/types'
import type { McpConnectionStatus } from '../lib/mcpStatus'

function clampStep(step: number): WizardStep {
  return Math.min(Math.max(step, 1), 5) as WizardStep
}

export function useWizard() {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1)
  const [formData, setFormData] = useState<WizardFormData>(defaultWizardFormData)
  const [isPreflightOk, setIsPreflightOk] = useState(false)
  const [mcpStatuses, setMcpStatuses] = useState<McpConnectionStatus[]>([])

  function setStep(step: number) {
    setCurrentStep(clampStep(step))
  }

  function nextStep() {
    setCurrentStep((step) => clampStep(step + 1))
  }

  function prevStep() {
    setCurrentStep((step) => clampStep(step - 1))
  }

  function setPreset(id: PresetId) {
    const preset = getPreset(id)
    if (!preset) return

    setFormData({
      preset: id,
      persona: { ...preset.persona },
      tasks: { ...preset.tasks },
      permissions: {
        allow: [...preset.permissions.allow],
        approvalRequired: [...preset.permissions.approvalRequired],
        deny: [...preset.permissions.deny],
      },
      routeMode: preset.routeMode,
      mcps: [...preset.mcps],
      channelIds: [],
    })
  }

  function updatePersona(value: Partial<PersonaForm>) {
    setFormData((current) => ({
      ...current,
      persona: { ...current.persona, ...value },
    }))
  }

  function updateTasks(value: Partial<TasksForm>) {
    setFormData((current) => ({
      ...current,
      tasks: { ...current.tasks, ...value },
    }))
  }

  function updatePermissions(value: Partial<PermissionsForm>) {
    setFormData((current) => ({
      ...current,
      permissions: { ...current.permissions, ...value },
    }))
  }

  function setRouteMode(routeMode: RouteMode) {
    setFormData((current) => ({ ...current, routeMode }))
  }

  function updateMcps(mcps: string[]) {
    setFormData((current) => ({ ...current, mcps }))
  }

  function updateChannelIds(channelIds: string[]) {
    setFormData((current) => ({ ...current, channelIds }))
  }

  return {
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
    setRouteMode,
    updateMcps,
    updateChannelIds,
  }
}
