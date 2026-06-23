'use client'

import { useEffect, useState } from 'react'
import { isLiveDeployPreflightOk } from '../lib/preflight'
import type { PreflightResult } from '../lib/types'

export function PreflightBadge({ onResult }: { onResult: (ok: boolean) => void }) {
  const [result, setResult] = useState<PreflightResult | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    fetch('/api/preflight')
      .then((response) => response.json())
      .then((data: PreflightResult) => {
        if (!mounted) return
        setResult(data)
        onResult(isLiveDeployPreflightOk(data))
      })
      .catch(() => {
        if (mounted) onResult(false)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [onResult])

  if (loading) {
    return (
      <div
        className="text-mono flex items-center gap-2 rounded-lg px-3 py-2 text-xs"
        style={{ background: 'var(--surface-sub)', border: '1px solid var(--border)', color: 'var(--muted)' }}
      >
        <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: 'var(--subtle)' }} aria-hidden="true" />
        Pre-flight 확인 중
      </div>
    )
  }

  if (!result) {
    return (
      <div
        className="text-mono rounded-lg px-3 py-2 text-xs font-medium"
        style={{ background: 'var(--err-bg)', border: '1px solid var(--err-border)', color: 'var(--err-text)' }}
      >
        Pre-flight 실패
      </div>
    )
  }

  const checks = [
    { label: '스킬 링크', ok: result.symlink },
    { label: 'Claude CLI', ok: result.claude?.installed ?? false },
    { label: 'Claude 로그인', ok: result.claude?.authenticated ?? false },
    { label: 'Discord 토큰', ok: result.token },
    { label: 'chatId', ok: result.chatId.ok },
    { label: 'DM 정책', ok: result.dmPolicy !== null },
  ]

  const passCount = checks.filter((c) => c.ok).length
  const allOk = passCount === checks.length

  return (
    <div
      className="flex items-stretch overflow-hidden rounded-lg"
      style={{
        background: 'var(--surface)',
        border: `1px solid ${allOk ? 'rgba(12,138,115,0.30)' : 'var(--warn-border)'}`,
        boxShadow: 'var(--shadow-sm)',
      }}
    >
      {/* Summary cap */}
      <div
        className="text-mono flex items-center gap-2 px-3 py-2 text-xs font-semibold"
        style={{
          background: allOk ? 'var(--brand-dim)' : 'var(--warn-bg)',
          color: allOk ? 'var(--brand-text)' : 'var(--warn-text)',
          borderRight: `1px solid ${allOk ? 'rgba(12,138,115,0.20)' : 'var(--warn-border)'}`,
        }}
      >
        <span className={allOk ? 'led led-on' : 'led led-off'} aria-hidden="true" />
        Pre-flight {passCount}/{checks.length}
      </div>

      {/* Individual checks */}
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
        {checks.map((check) => (
          <span
            key={check.label}
            className="text-mono flex items-center gap-1.5 text-[11px] font-medium"
            style={{ color: check.ok ? 'var(--brand-text)' : 'var(--warn-text)' }}
          >
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: check.ok ? 'var(--brand)' : 'var(--warn)' }}
              aria-hidden="true"
            />
            {check.label}: {check.ok ? 'OK' : '확인'}
          </span>
        ))}
      </div>
    </div>
  )
}
