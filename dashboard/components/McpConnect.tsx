'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { catalogEntry } from '../lib/mcpCatalog'
import type { McpConnectionStatus, McpState } from '../lib/mcpStatus'

export interface McpConnectProps {
  mcps: string[]
  mode: 'full' | 'summary'
  onStatusChange?: (statuses: McpConnectionStatus[]) => void
}

const STATE_LABEL: Record<McpState, string> = {
  'not-installed': '미설치',
  installing: '설치 중',
  'needs-auth': '인증 필요',
  connected: '연결 완료',
  failed: '실패',
  manual: '수동 설정',
}

async function fetchStatus(ids: string[]): Promise<McpConnectionStatus[]> {
  if (ids.length === 0) return []
  const res = await fetch(`/api/mcp/status?ids=${encodeURIComponent(ids.join(','))}`)
  if (!res.ok) return []
  return (await res.json()) as McpConnectionStatus[]
}

export function McpConnect({ mcps, mode, onStatusChange }: McpConnectProps) {
  const [statuses, setStatuses] = useState<McpConnectionStatus[]>([])
  const [keys, setKeys] = useState<Record<string, string>>({})
  const onStatusChangeRef = useRef(onStatusChange)
  useEffect(() => {
    onStatusChangeRef.current = onStatusChange
  })

  const refresh = useCallback(async () => {
    const next = await fetchStatus(mcps)
    setStatuses(next)
    onStatusChangeRef.current?.(next)
  }, [mcps])

  // Poll until everything is settled (connected or manual).
  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout>
    const tick = async () => {
      if (!active) return
      const next = await fetchStatus(mcps)
      if (!active) return
      setStatuses(next)
      onStatusChangeRef.current?.(next)
      const settled = next.every((s) => s.state === 'connected' || s.state === 'manual')
      if (!settled) timer = setTimeout(tick, 2500)
    }
    void tick()
    return () => { active = false; clearTimeout(timer) }
  }, [mcps])

  const install = useCallback(async (id: string, secrets?: Record<string, string>) => {
    setStatuses((cur) => cur.map((s) => (s.id === id ? { ...s, state: 'installing' } : s)))
    await fetch('/api/mcp/install', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(secrets ? { id, secrets } : { id }),
    })
    await refresh()
  }, [refresh])

  // Auto-register http (auto) servers as soon as they're detected as not-installed.
  // Deferred to a microtask so the optimistic setState in install() doesn't run
  // synchronously inside the effect body (cascading-render lint rule).
  useEffect(() => {
    const pending = statuses
      .filter((s) => catalogEntry(s.id)?.tier === 'auto' && s.state === 'not-installed')
      .map((s) => s.id)
    if (pending.length === 0) return
    const timer = setTimeout(() => {
      for (const id of pending) void install(id)
    }, 0)
    return () => clearTimeout(timer)
  }, [statuses, install])

  if (mode === 'summary') {
    return (
      <div className="flex flex-wrap gap-1.5" aria-live="polite">
        {statuses.length === 0 ? (
          <span className="text-xs text-stone-400">감지된 MCP 없음</span>
        ) : (
          statuses.map((s) => (
            <span key={s.id} className="h-7 rounded-full border border-stone-300 px-3 text-xs leading-7 text-stone-700">
              {catalogEntry(s.id)?.label ?? s.id} · {STATE_LABEL[s.state]}
            </span>
          ))
        )}
      </div>
    )
  }

  return (
    <div className="grid gap-2" aria-live="polite">
      {statuses.length === 0 ? (
        <span className="text-xs text-stone-400">업무를 입력하면 여기에 표시됩니다.</span>
      ) : (
        statuses.map((s) => {
          const entry = catalogEntry(s.id)
          const label = entry?.label ?? s.id
          return (
            <div key={s.id} className="flex flex-col gap-1 rounded-md border border-stone-200 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-stone-800">{label}</span>
                <span className="text-xs text-stone-500">{STATE_LABEL[s.state]}</span>
              </div>

              {entry?.tier === 'key' && entry.install.method === 'mcp-add-stdio' && s.state !== 'connected' ? (
                <div className="flex gap-2">
                  <input
                    aria-label={entry.install.envKey}
                    type="password"
                    placeholder={`${entry.install.envKey} 입력`}
                    value={keys[s.id] ?? ''}
                    onChange={(e) => setKeys((k) => ({ ...k, [s.id]: e.target.value }))}
                    className="flex-1 rounded-md border border-stone-300 px-2 py-1 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const envKey = entry.install.method === 'mcp-add-stdio' ? entry.install.envKey : ''
                      void install(s.id, { [envKey]: keys[s.id] ?? '' })
                    }}
                    className="rounded-md bg-teal-700 px-3 text-sm font-semibold text-white"
                  >
                    연결
                  </button>
                </div>
              ) : null}

              {entry?.tier === 'auto' && s.state === 'needs-auth' ? (
                <p className="text-xs text-stone-500">등록 완료 — claude 세션에서 <code>/mcp</code> 로 인증을 완료하세요.</p>
              ) : null}

              {entry?.tier === 'manual' && entry.install.method === 'manual' ? (
                <div className="text-xs text-stone-500">
                  <p>수동 설정 필요:</p>
                  <ol className="ml-4 list-decimal">
                    {entry.install.steps.map((step, i) => <li key={i}>{step}</li>)}
                  </ol>
                  <a href={entry.install.guideUrl} target="_blank" rel="noreferrer" className="text-teal-700 underline">
                    설정 가이드 열기
                  </a>
                </div>
              ) : null}
            </div>
          )
        })
      )}
    </div>
  )
}
