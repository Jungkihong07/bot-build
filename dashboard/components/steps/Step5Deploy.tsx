'use client'

import { useEffect, useRef, useState } from 'react'
import type { WizardFormData } from '../../lib/types'
import { McpConnect } from '../McpConnect'
import type { McpConnectionStatus } from '../../lib/mcpStatus'

interface Step5DeployProps {
  formData: WizardFormData
  preflightOk: boolean
  mcpStatuses: McpConnectionStatus[]
  onPrev: () => void
}

type DeployState = 'idle' | 'running' | 'done' | 'error'

interface ActivationStatus {
  channelsRunning: boolean
  launchdLabels: string[]
  cronInstalled: boolean
  operationsExists: boolean
}

function CheckRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <span
        className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs"
        style={
          ok
            ? { background: 'var(--brand)', color: '#fff' }
            : { background: 'var(--surface-sub)', color: 'var(--subtle)', border: '1.5px solid var(--border-strong)' }
        }
        aria-hidden="true"
      >
        {ok ? (
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M2 5l2.5 2.5 3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg width="6" height="6" viewBox="0 0 6 6" fill="none">
            <circle cx="3" cy="3" r="2" fill="currentColor" />
          </svg>
        )}
      </span>
      <span className="text-sm" style={{ color: ok ? 'var(--foreground)' : 'var(--subtle)' }}>{label}</span>
    </li>
  )
}

export function Step5Deploy({ formData, preflightOk, mcpStatuses, onPrev }: Step5DeployProps) {
  const [state, setState] = useState<DeployState>('idle')
  const [mode, setMode] = useState<'dry-run' | 'live' | null>(null)
  const [logs, setLogs] = useState<string[]>([])
  const [files, setFiles] = useState<string[]>([])
  const [status, setStatus] = useState<ActivationStatus | null>(null)
  const [statusLoading, setStatusLoading] = useState(false)
  const eventSourceRef = useRef<EventSource | null>(null)

  useEffect(() => {
    return () => eventSourceRef.current?.close()
  }, [])

  async function checkActivation() {
    setStatusLoading(true)
    try {
      const response = await fetch('/api/activation-status')
      setStatus((await response.json()) as ActivationStatus)
    } catch {
      setStatus(null)
    } finally {
      setStatusLoading(false)
    }
  }

  async function startDeploy(dryRun: boolean) {
    eventSourceRef.current?.close()
    setState('running')
    setMode(dryRun ? 'dry-run' : 'live')
    setLogs([])
    setFiles([])
    setStatus(null)

    let response: Response
    try {
      response = await fetch('/api/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dryRun, formData }),
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'deploy request failed'
      setLogs([message])
      setState('error')
      return
    }

    if (!response.ok) {
      const body = await response.json().catch(() => null) as { error?: string } | null
      setLogs([body?.error ?? 'deploy request failed'])
      setState('error')
      return
    }

    const body = (await response.json()) as { jobId: string }
    const source = new EventSource(`/api/status/${body.jobId}`)
    eventSourceRef.current = source

    // Once the stream reports a terminal result we close it ourselves; the
    // resulting connection-close fires `onerror`, which must NOT clobber the
    // already-settled state (otherwise a successful run flashes as an error).
    let settled = false

    source.onmessage = (event) => {
      const data = JSON.parse(event.data) as { line?: string; done?: boolean; error?: string; files?: string[] }
      const line = data.line
      const error = data.error
      if (line) setLogs((current) => [...current, line])
      if (data.files) setFiles(data.files)
      if (data.done) {
        settled = true
        setState('done')
        source.close()
      }
      if (error) {
        settled = true
        setLogs((current) => [...current, error])
        setState('error')
        source.close()
      }
    }

    source.onerror = () => {
      if (settled) return
      setState('error')
      source.close()
    }
  }

  return (
    <section className="flex h-full flex-col">
      <div className="mb-6">
        <p className="eyebrow">5 / 5</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-950" style={{ letterSpacing: '-0.02em' }}>생성 검증</h2>
      </div>

      <div className="grid flex-1 min-h-0 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Config summary card */}
        <div
          className="rounded-xl p-5"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <dl className="grid gap-3 text-sm">
            <div
              className="flex justify-between gap-4 pb-3"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <dt style={{ color: 'var(--muted)' }}>프리셋</dt>
              <dd className="font-semibold" style={{ color: 'var(--foreground)' }}>{formData.preset ?? 'Z'}</dd>
            </div>
            <div
              className="flex justify-between gap-4 pb-3"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <dt style={{ color: 'var(--muted)' }}>톤</dt>
              <dd className="font-semibold" style={{ color: 'var(--foreground)' }}>{formData.persona.tone}</dd>
            </div>
            <div
              className="flex justify-between gap-4 pb-3"
              style={{ borderBottom: '1px solid var(--border)' }}
            >
              <dt style={{ color: 'var(--muted)' }}>MCP</dt>
              <dd className="text-right font-semibold" style={{ color: 'var(--foreground)' }}>
                {formData.mcps.length ? formData.mcps.join(', ') : '직접 입력'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt style={{ color: 'var(--muted)' }}>사전검사</dt>
              <dd
                className="font-semibold"
                style={{ color: preflightOk ? 'var(--brand-text)' : 'var(--warn-text)' }}
              >
                {preflightOk ? '통과' : '필요'}
              </dd>
            </div>
          </dl>

          {(() => {
            const pending = mcpStatuses.filter((s) => s.state !== 'connected' && s.state !== 'manual')
            return pending.length > 0 ? (
              <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800">
                아직 연결되지 않은 MCP: {pending.map((s) => s.id).join(', ')} — 지금 배포해도 되지만, 인증 완료 전엔 해당 기능이 동작하지 않습니다.
              </div>
            ) : null
          })()}
          <div className="mt-4">
            <McpConnect mcps={mcpStatuses.map((s) => s.id)} mode="summary" />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={state === 'running'}
              onClick={() => startDeploy(true)}
              className="btn-primary"
            >
              검증 생성
            </button>
            <button
              type="button"
              disabled={state === 'running' || !preflightOk}
              onClick={() => startDeploy(false)}
              className="btn-ghost"
            >
              실제 배포
            </button>
          </div>
        </div>

        {/* Log terminal */}
        <div
          className="flex min-h-[16rem] flex-col overflow-hidden rounded-xl"
          style={{
            background: '#0f1117',
            border: '1px solid #2a2d36',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div
            className="flex items-center gap-1.5 px-4 py-2.5"
            style={{ borderBottom: '1px solid #2a2d36', background: '#181b24' }}
            aria-hidden="true"
          >
            <span className="h-3 w-3 rounded-full" style={{ background: '#ff5f57' }} />
            <span className="h-3 w-3 rounded-full" style={{ background: '#febc2e' }} />
            <span className="h-3 w-3 rounded-full" style={{ background: '#28c840' }} />
            <span className="ml-2 text-xs" style={{ color: '#4b5063', fontFamily: 'var(--font-mono)' }}>실행 로그</span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', lineHeight: '1.6' }}>
            {logs.length === 0 ? (
              <p style={{ color: '#4b5063' }}>대기 중</p>
            ) : (
              logs.map((line, index) => (
                <p key={`${line}-${index}`} style={{ color: '#c9d1d9' }}>{line}</p>
              ))
            )}
            {state === 'running' ? (
              <p style={{ color: '#0d9e89' }}>
                <span className="animate-pulse">running</span>
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Done banner */}
      {state === 'done' ? (
        <div
          className="mt-4 rounded-xl p-4"
          style={{
            background: 'var(--brand-dim)',
            border: '1px solid rgba(13,122,107,0.25)',
          }}
        >
          <p className="font-semibold text-sm" style={{ color: 'var(--brand-text)' }}>
            {mode === 'live' ? '✅ 배포 완료 — Discord 알림 전송됨' : '봇 생성 경로 검증 완료'}
          </p>
          {mode === 'live' ? (
            <p className="mt-1 text-sm" style={{ color: 'var(--brand-text)', opacity: 0.85 }}>
              봇이 Discord DM으로 &ldquo;배포 완료&rdquo;를 보냈습니다. 휴대폰 알림을 확인하세요.
            </p>
          ) : null}
          {files.length ? (
            <p className="mt-1 break-all text-xs" style={{ color: 'var(--brand-text)', opacity: 0.7 }}>{files.join(' · ')}</p>
          ) : null}
        </div>
      ) : null}

      {/* Activation check */}
      {state === 'done' && mode === 'live' ? (
        <div
          className="mt-4 rounded-xl p-4"
          style={{
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div className="flex items-center justify-between gap-4">
            <p className="font-semibold text-sm" style={{ color: 'var(--foreground)' }}>첫 가동 점검</p>
            <button
              type="button"
              onClick={checkActivation}
              disabled={statusLoading}
              className="btn-ghost h-9 px-4 text-xs"
            >
              {statusLoading ? '점검 중' : '활성화 상태 확인'}
            </button>
          </div>

          {status ? (
            <ul className="mt-3 grid gap-2">
              <CheckRow ok={status.channelsRunning} label="Discord channels 세션 실행 중" />
              <CheckRow ok={status.launchdLabels.length > 0} label={`launchd 스케줄 로드됨 (${status.launchdLabels.length}개)`} />
              <CheckRow ok={status.cronInstalled} label="cron 즉시 알림 폴링 등록됨" />
              <CheckRow ok={status.operationsExists} label="OPERATIONS.md 설치됨" />
            </ul>
          ) : null}

          <p className="mt-3 text-xs leading-5" style={{ color: 'var(--muted)' }}>
            마지막으로 폰 Discord DM에서{' '}
            <span className="font-semibold" style={{ color: 'var(--foreground)' }}>&ldquo;오늘 브리핑해줘&rdquo;</span>
            {' '}를 보내 30초 내 봇 응답을 확인하세요.
          </p>
        </div>
      ) : null}

      {/* Error banner */}
      {state === 'error' ? (
        <div
          className="mt-4 rounded-xl p-4 text-sm font-medium"
          style={{
            background: 'var(--err-bg)',
            border: '1px solid var(--err-border)',
            color: 'var(--err-text)',
          }}
        >
          실행 중 오류가 발생했습니다.
        </div>
      ) : null}

      <div
        className="mt-auto flex justify-between border-t pt-5"
        style={{ borderColor: 'var(--border)' }}
      >
        <button
          type="button"
          onClick={onPrev}
          disabled={state === 'running'}
          className="btn-ghost"
        >
          이전
        </button>
      </div>
    </section>
  )
}
