import type { PreflightResult } from './types'

export function isLiveDeployPreflightOk(result: PreflightResult): boolean {
  return (
    result.symlink &&
    result.claude.installed &&
    result.claude.authenticated &&
    result.token &&
    result.chatId.ok &&
    result.dmPolicy !== null
  )
}
