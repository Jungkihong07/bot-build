import { NextRequest, NextResponse } from 'next/server'
import type { DeployRequest, DeployResponse } from '../../../lib/types'
import { writeDryRunBotArtifacts } from '../../../lib/claude'
import { appendJobLog, jobLogs, markJobDone, markJobError } from '../../../lib/deployJobs'
import { isLiveDeployPreflightOk } from '../../../lib/preflight'
import { detectChannelsState, provisionBot, restartChannelsSession } from '../../../lib/provisioner'
import { notifyDeployment } from '../../../lib/discord'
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
    const ok = isLiveDeployPreflightOk(preflight)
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

  try {
    const projectRoot = rootDir()
    const channelsState = detectChannelsState()
    const activate = process.env.BOT_BUILD_NO_RESTART !== '1'
    const result = provisionBot(
      projectRoot,
      body.formData,
      channelsState,
      activate ? { channelIds: body.formData.channelIds ?? [] } : undefined,
    )
    const job = jobLogs.get(jobId)
    if (job) {
      job.logs.push(...result.logs)
      job.files = result.files
      if (activate) {
        job.logs.push(...restartChannelsSession(projectRoot, channelsState))
        // Deployment is only "complete" once Discord confirms it — send the
        // confirmation DM and gate completion on its success.
        const notify = await notifyDeployment(body.formData)
        job.logs.push(...notify.logs)
        if (notify.ok) {
          markJobDone(jobId)
        } else {
          markJobError(jobId, notify.error ?? 'Discord 배포 확인 실패')
        }
      } else {
        markJobDone(jobId)
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'bot provisioning failed'
    appendJobLog(jobId, `[ERR] ${message}`)
    markJobError(jobId, message)
    return NextResponse.json({ error: message }, { status: 500 })
  }

  return NextResponse.json({ jobId, mode } satisfies DeployResponse)
}
