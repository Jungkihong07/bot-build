'use client'

import { useEffect, useRef, useState } from 'react'
import type { WizardFormData } from '../../lib/types'

interface Step5DeployProps {
  formData: WizardFormData
  preflightOk: boolean
  onPrev: () => void
}

type DeployState = 'idle' | 'running' | 'done' | 'error'

export function Step5Deploy({ formData, preflightOk, onPrev }: Step5DeployProps) {
  const [state, setState] = useState<DeployState>('idle')
  const [logs, setLogs] = useState<string[]>([])
  const [files, setFiles] = useState<string[]>([])
  const eventSourceRef = useRef<EventSource | null>(null)

  useEffect(() => {
    return () => eventSourceRef.current?.close()
  }, [])

  async function startDeploy(dryRun: boolean) {
    eventSourceRef.current?.close()
    setState('running')
    setLogs([])
    setFiles([])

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

    source.onmessage = (event) => {
      const data = JSON.parse(event.data) as { line?: string; done?: boolean; error?: string; files?: string[] }
      const line = data.line
      const error = data.error
      if (line) setLogs((current) => [...current, line])
      if (data.files) setFiles(data.files)
      if (data.done) {
        setState('done')
        source.close()
      }
      if (error) {
        setLogs((current) => [...current, error])
        setState('error')
        source.close()
      }
    }

    source.onerror = () => {
      setState('error')
      source.close()
    }
  }

  return (
    <section className="flex h-full flex-col">
      <div className="mb-5">
        <p className="text-sm font-medium text-teal-700">5 / 5</p>
        <h2 className="mt-1 text-2xl font-semibold text-stone-950">생성 검증</h2>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="rounded-md border border-stone-200 bg-white p-5">
          <dl className="grid gap-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">프리셋</dt>
              <dd className="font-medium text-stone-950">{formData.preset ?? 'Z'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">톤</dt>
              <dd className="font-medium text-stone-950">{formData.persona.tone}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">MCP</dt>
              <dd className="text-right font-medium text-stone-950">{formData.mcps.length ? formData.mcps.join(', ') : '직접 입력'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-stone-500">사전검사</dt>
              <dd className="font-medium text-stone-950">{preflightOk ? '통과' : '필요'}</dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={state === 'running'}
              onClick={() => startDeploy(true)}
              className="h-10 rounded-md bg-teal-700 px-5 text-sm font-semibold text-white disabled:bg-stone-300"
            >
              검증 생성
            </button>
            <button
              type="button"
              disabled={state === 'running' || !preflightOk}
              onClick={() => startDeploy(false)}
              className="h-10 rounded-md border border-stone-300 px-5 text-sm font-semibold text-stone-700 disabled:text-stone-300"
            >
              실제 배포
            </button>
          </div>
        </div>

        <div className="rounded-md border border-stone-200 bg-stone-950 p-4 text-sm text-stone-100">
          <p className="mb-3 font-semibold">실행 로그</p>
          <div className="h-56 overflow-y-auto font-mono text-xs leading-6">
            {logs.length === 0 ? <p className="text-stone-500">대기 중</p> : logs.map((line, index) => <p key={`${line}-${index}`}>{line}</p>)}
            {state === 'running' ? <p className="text-teal-300">running</p> : null}
          </div>
        </div>
      </div>

      {state === 'done' ? (
        <div className="mt-4 rounded-md border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
          <p className="font-semibold">봇 생성 경로 검증 완료</p>
          {files.length ? <p className="mt-1 text-teal-800">{files.join(' · ')}</p> : null}
        </div>
      ) : null}

      {state === 'error' ? (
        <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
          실행 중 오류가 발생했습니다.
        </div>
      ) : null}

      <div className="mt-auto flex justify-between border-t border-stone-200 pt-4">
        <button type="button" onClick={onPrev} disabled={state === 'running'} className="h-10 rounded-md border border-stone-300 px-5 text-sm font-semibold text-stone-700 disabled:text-stone-300">
          이전
        </button>
      </div>
    </section>
  )
}
