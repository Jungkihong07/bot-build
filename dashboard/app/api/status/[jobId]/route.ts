import { NextRequest } from 'next/server'
import { jobLogs } from '../../../../lib/deployJobs'

interface RouteContext {
  params: Promise<{ jobId: string }>
}

export async function GET(_req: NextRequest, context: RouteContext) {
  const { jobId } = await context.params
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      let offset = 0
      let closed = false

      function send(payload: unknown) {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`))
      }

      function finish(payload: unknown) {
        if (closed) return
        send(payload)
        closed = true
        clearInterval(interval)
        clearTimeout(timeout)
        controller.close()
      }

      const interval = setInterval(() => {
        const job = jobLogs.get(jobId)
        if (!job) {
          finish({ error: 'job_not_found' })
          return
        }

        const lines = job?.logs ?? []

        for (const line of lines.slice(offset)) {
          send({ line })
        }
        offset = lines.length

        if (job.status === 'error') {
          finish({ error: job.error ?? 'job_failed', files: job.files, mode: job.mode })
        }

        if (job.status === 'done') {
          finish({ done: true, files: job.files, mode: job.mode })
        }
      }, 50)

      const timeout = setTimeout(() => {
        finish({ error: 'timeout' })
      }, 300_000)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
