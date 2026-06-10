import { spawn } from 'child_process'
import { NextRequest, NextResponse } from 'next/server'
import type { DeployRequest, DeployResponse } from '../../../lib/types'
import { buildDeployPrompt, claudeCliPath, writeDryRunBotArtifacts } from '../../../lib/claude'
import { appendJobLog, jobLogs, markJobDone, markJobError } from '../../../lib/deployJobs'
import { runPreflight } from '../preflight/checks'

function rootDir(): string {
  return process.cwd().endsWith('/dashboard') ? process.cwd().slice(0, -'/dashboard'.length) : process.cwd()
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as DeployRequest
  const jobId = `deploy-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const mode: DeployResponse['mode'] = body.dryRun ? 'dry-run' : 'live'

  if (!body.dryRun) {
    const preflight = runPreflight()
    const ok = preflight.symlink && preflight.claude?.installed && preflight.claude.authenticated && preflight.token && preflight.chatId.ok && preflight.dmPolicy !== null
    if (!ok) {
      return NextResponse.json({ error: 'preflight_failed', preflight }, { status: 412 })
    }
  }

  jobLogs.set(jobId, { mode, logs: [], status: 'running', done: false, files: [] })

  if (body.dryRun) {
    try {
      const result = writeDryRunBotArtifacts(rootDir(), body.formData)
      const job = jobLogs.get(jobId)
      if (job) {
        job.logs.push(...result.logs)
        job.files = result.files.map((file) => file.path)
        markJobDone(jobId)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'dry-run artifact creation failed'
      appendJobLog(jobId, `[ERR] ${message}`)
      markJobError(jobId, message)
      return NextResponse.json({ error: message }, { status: 500 })
    }
    return NextResponse.json({ jobId, mode } satisfies DeployResponse)
  }

  const prompt = buildDeployPrompt(body.formData)
  const child = spawn(claudeCliPath(), ['-p', prompt], {
    cwd: rootDir(),
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  child.stdout.on('data', (data: Buffer) => {
    data.toString().split('\n').filter(Boolean).forEach((line) => appendJobLog(jobId, line))
  })

  child.stderr.on('data', (data: Buffer) => {
    data.toString().split('\n').filter(Boolean).forEach((line) => appendJobLog(jobId, `[ERR] ${line}`))
  })

  child.on('error', (error) => {
    const message = `claude 실행 실패: ${error.message}`
    appendJobLog(jobId, `[ERR] ${message}`)
    markJobError(jobId, message)
  })

  child.on('close', (code) => {
    appendJobLog(jobId, `[DONE] exit code: ${code}`)
    if (code === 0) {
      markJobDone(jobId)
    } else {
      markJobError(jobId, `claude 종료 코드: ${code}`)
    }
  })

  return NextResponse.json({ jobId, mode } satisfies DeployResponse)
}
