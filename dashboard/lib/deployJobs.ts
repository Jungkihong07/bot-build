import type { DeployResponse } from './types'

export interface JobState {
  mode: DeployResponse['mode']
  logs: string[]
  status: 'running' | 'done' | 'error'
  done: boolean
  files: string[]
  error?: string
}

export const jobLogs = new Map<string, JobState>()

export function appendJobLog(jobId: string, line: string) {
  const job = jobLogs.get(jobId)
  if (!job) return
  job.logs.push(line)
}

function scheduleJobCleanup(jobId: string) {
  setTimeout(() => jobLogs.delete(jobId), 10 * 60 * 1000).unref()
}

export function markJobDone(jobId: string) {
  const job = jobLogs.get(jobId)
  if (!job || job.status === 'error') return
  job.status = 'done'
  job.done = true
  scheduleJobCleanup(jobId)
}

export function markJobError(jobId: string, error: string) {
  const job = jobLogs.get(jobId)
  if (!job) return
  job.status = 'error'
  job.done = false
  job.error = error
  scheduleJobCleanup(jobId)
}
