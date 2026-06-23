import { spawnSync } from 'child_process'

// Single-quote a string for safe embedding in a POSIX shell command.
export function shellQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`
}

// Resolve an absolute path to the `claude` CLI. launchd and cron run with a
// minimal PATH (/usr/bin:/bin) that does NOT include Homebrew or ~/.local, so a
// bare `claude` would fail with "command not found". Prefer an explicit override,
// then ask a login shell (which loads the user's profile/PATH).
export function resolveCliPath(): string {
  if (process.env.CLAUDE_CLI_PATH) return process.env.CLAUDE_CLI_PATH
  const r = spawnSync('/bin/zsh', ['-lc', 'command -v claude'], { encoding: 'utf-8' })
  const resolved = r.status === 0 ? r.stdout.trim().split('\n').pop()?.trim() : ''
  return resolved || 'claude'
}

// Build the inner shell invocation that cd's into the project and runs `claude -p`.
// Returned unquoted: launchd passes it as a single argv element; cron wraps it again.
export function buildClaudeInvocation(rootDir: string, cliPath: string, task: string): string {
  return `cd ${shellQuote(rootDir)} && ${shellQuote(cliPath)} -p ${shellQuote(task)}`
}
