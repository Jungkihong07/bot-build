import { existsSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'
import { spawnSync } from 'child_process'
import { CRON_MARKER } from './cron'
import { detectChannelsState } from './provisioner'

export interface ActivationStatus {
  channelsRunning: boolean
  launchdLabels: string[]
  cronInstalled: boolean
  operationsExists: boolean
}

export interface InspectActivationDeps {
  homeDir?: string
  detectChannels?: () => boolean
  listLaunchd?: () => string
  readCrontab?: () => string
  fileExists?: (absPath: string) => boolean
}

const LAUNCHD_PREFIX = 'com.marketing-os.'

function parseLaunchdLabels(output: string): string[] {
  return output
    .split('\n')
    .map((line) => line.trim().split(/\s+/).pop() ?? '')
    .filter((label) => label.startsWith(LAUNCHD_PREFIX))
}

// Read-only inspection of whether the bot's scheduled automation is actually live.
// Backs the STEP 6 first-run verification panel.
export function inspectActivation(deps?: InspectActivationDeps): ActivationStatus {
  const home = deps?.homeDir ?? homedir()
  const detectChannels = deps?.detectChannels ?? (() => detectChannelsState().channelsRunning)
  const listLaunchd = deps?.listLaunchd ?? (() => {
    const r = spawnSync('launchctl', ['list'], { encoding: 'utf-8' })
    return r.status === 0 ? r.stdout : ''
  })
  const readCrontab = deps?.readCrontab ?? (() => {
    const r = spawnSync('crontab', ['-l'], { encoding: 'utf-8' })
    return r.status === 0 ? r.stdout : ''
  })
  const fileExists = deps?.fileExists ?? ((p: string) => existsSync(p))

  return {
    channelsRunning: detectChannels(),
    launchdLabels: parseLaunchdLabels(listLaunchd()),
    cronInstalled: readCrontab().includes(CRON_MARKER),
    operationsExists: fileExists(join(home, '.claude', 'channels', 'discord', 'OPERATIONS.md')),
  }
}
