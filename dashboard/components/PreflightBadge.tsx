'use client'

import { useEffect, useState } from 'react'
import type { PreflightResult } from '../lib/types'

function preflightOk(result: PreflightResult): boolean {
  return result.symlink && result.claude.installed && result.claude.authenticated && result.token && result.chatId.ok && result.dmPolicy === 'allowlist'
}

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
        onResult(preflightOk(data))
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
    return <div className="rounded-md border border-stone-200 bg-white px-3 py-2 text-sm text-stone-500">Pre-flight 확인 중</div>
  }

  if (!result) {
    return <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">Pre-flight 실패</div>
  }

  const checks = [
    { label: '스킬 링크', ok: result.symlink },
    { label: 'Claude CLI', ok: result.claude.installed },
    { label: 'Claude 로그인', ok: result.claude.authenticated },
    { label: 'Discord 토큰', ok: result.token },
    { label: 'chatId', ok: result.chatId.ok },
    { label: 'allowlist', ok: result.dmPolicy === 'allowlist' },
  ]

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-stone-200 bg-white px-3 py-2">
      {checks.map((check) => (
        <span
          key={check.label}
          className={[
            'rounded-full px-2 py-1 text-xs font-medium',
            check.ok ? 'bg-teal-50 text-teal-800' : 'bg-amber-50 text-amber-800',
          ].join(' ')}
        >
          {check.label}: {check.ok ? 'OK' : '확인'}
        </span>
      ))}
    </div>
  )
}
