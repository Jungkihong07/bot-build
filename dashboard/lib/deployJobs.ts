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

export function markJobDone(jobId: string) {
  const job = jobLogs.get(jobId)
  if (!job || job.status === 'error') return
  job.status = 'done'
  job.done = true
}

export function markJobError(jobId: string, error: string) {
  const job = jobLogs.get(jobId)
  if (!job) return
  job.status = 'error'
  job.done = false
  job.error = error
}
