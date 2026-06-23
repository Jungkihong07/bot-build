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
