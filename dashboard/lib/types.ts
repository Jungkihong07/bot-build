export type PresetId = 'A' | 'B' | 'C' | 'D' | 'E' | 'Z'
export type WizardStep = 1 | 2 | 3 | 4 | 5

export type PersonaTone = 'subordinate' | 'friendly' | 'formal'
export type PersonaLanguage = 'ko' | 'en' | 'mixed'
export type RouteMode = 'dm' | 'channels'

export interface PersonaForm {
  signature: string
  tone: PersonaTone
  language: PersonaLanguage
  maxLines: number
}

export interface TasksForm {
  daily: string
  weekly: string
  instant: string
  // Schedule controls. Optional for backward compatibility; when omitted the
  // schedulers fall back to the historical defaults (daily 07:00, weekly Monday
  // 07:00, instant hourly). See lib/schedule.ts.
  dailyTime?: string // "HH:MM"
  weeklyDay?: number // 0=Sun ... 6=Sat
  weeklyTime?: string // "HH:MM"
  instantIntervalMinutes?: number
}

export interface PermissionsForm {
  allow: string[]
  approvalRequired: string[]
  deny: string[]
}

export interface Preset {
  id: PresetId
  name: string
  category: 'basic' | 'advanced' | 'custom'
  summary: string
  persona: PersonaForm
  tasks: TasksForm
  permissions: PermissionsForm
  routeMode: RouteMode
  mcps: string[]
}

export interface WizardFormData {
  preset: PresetId | null
  persona: PersonaForm
  tasks: TasksForm
  permissions: PermissionsForm
  routeMode: RouteMode
  mcps: string[]
  channelIds?: string[]
}

export interface WizardState {
  currentStep: WizardStep
  formData: WizardFormData
  isPreflightOk: boolean
}

export interface PreflightResult {
  symlink: boolean
  claude: {
    installed: boolean
    authenticated: boolean
    authMethod: string | null
    apiProvider: string | null
    error: string | null
  }
  token: boolean
  chatId: { ok: boolean; senderId: string | null }
  dmPolicy: 'allowlist' | 'pairing' | 'disabled' | null
}

export interface DeployRequest {
  formData: WizardFormData
  dryRun?: boolean
}

export interface DeployResponse {
  jobId: string
  mode: 'dry-run' | 'live'
}

export interface GeneratedFile {
  path: string
  content: string
}

export const defaultWizardFormData: WizardFormData = {
  preset: null,
  persona: {
    signature: '',
    tone: 'subordinate',
    language: 'ko',
    maxLines: 5,
  },
  tasks: {
    daily: '',
    weekly: '',
    instant: '',
    dailyTime: '07:00',
    weeklyDay: 1,
    weeklyTime: '07:00',
    instantIntervalMinutes: 60,
  },
  permissions: {
    allow: [],
    approvalRequired: [],
    deny: [],
  },
  routeMode: 'dm',
  mcps: [],
  channelIds: [],
}
