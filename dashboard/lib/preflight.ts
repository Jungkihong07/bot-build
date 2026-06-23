import type { PreflightResult } from './types'

export function isLiveDeployPreflightOk(result: PreflightResult): boolean {
  return (
    result.symlink &&
    (result.claude?.installed ?? false) &&
    (result.claude?.authenticated ?? false) &&
    result.token &&
    result.chatId.ok &&
    result.dmPolicy !== null
  )
}
