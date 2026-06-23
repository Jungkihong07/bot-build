import { spawnSync } from 'child_process'
import { resolveCliPath } from './cli'
import { catalogEntry } from './mcpCatalog'

export interface InstallMcpDeps {
  runAdd?: (args: string[]) => { status: number; stderr: string }
  cliPath?: string
}

export interface InstallOutcome {
  id: string
  ok: boolean
  needsAuth: boolean
  error?: string
}

export function installMcp(
  id: string,
  secrets: Record<string, string> = {},
  deps: InstallMcpDeps = {},
): InstallOutcome {
  const entry = catalogEntry(id)
  if (!entry) return { id, ok: false, needsAuth: false, error: '알 수 없는 MCP' }

  const inst = entry.install
  if (inst.method === 'manual') {
    return { id, ok: false, needsAuth: false, error: 'manual' }
  }

  const cliPath = deps.cliPath ?? resolveCliPath()
  const runAdd = deps.runAdd ?? ((args: string[]) => {
    const r = spawnSync(cliPath, args, { encoding: 'utf-8' })
    return { status: r.status ?? 1, stderr: r.stderr ?? '' }
  })

  if (inst.method === 'mcp-add-http') {
    const res = runAdd(['mcp', 'add', id, '--transport', 'http', inst.url])
    if (res.status !== 0) return { id, ok: false, needsAuth: false, error: res.stderr.trim() || '등록 실패' }
    // Registration is unattended; OAuth happens later inside the claude session (/mcp).
    return { id, ok: true, needsAuth: true }
  }

  // mcp-add-stdio (key tier)
  const key = secrets[inst.envKey]
  if (!key) return { id, ok: false, needsAuth: true, error: `${inst.envKey} 필요` }
  const res = runAdd(['mcp', 'add', id, '-e', `${inst.envKey}=${key}`, '--', ...inst.command])
  if (res.status !== 0) return { id, ok: false, needsAuth: false, error: res.stderr.trim() || '등록 실패' }
  return { id, ok: true, needsAuth: false }
}
