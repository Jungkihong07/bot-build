// Schedule-time helpers shared by launchd (plist StartCalendarInterval) and cron.
// The wizard lets the user pick when each task runs; these functions translate
// those choices into the formats each scheduler expects, falling back to the
// historical defaults (daily 07:00, weekly Monday 07:00, instant hourly) when a
// value is missing or malformed.

export const DEFAULT_DAILY_TIME = '07:00'
export const DEFAULT_WEEKLY_TIME = '07:00'
export const DEFAULT_WEEKLY_DAY = 1 // Monday (launchd Weekday: 0/7=Sun, 1=Mon ... 6=Sat)
export const DEFAULT_INSTANT_INTERVAL_MINUTES = 60

export const WEEKDAY_LABELS: Record<number, string> = {
  0: '일요일',
  1: '월요일',
  2: '화요일',
  3: '수요일',
  4: '목요일',
  5: '금요일',
  6: '토요일',
}

// Parse "HH:MM" into hour/minute, clamping to a valid 24h time. Returns the
// provided fallback when the input is empty or not a well-formed time.
export function parseHHMM(
  value: string | undefined,
  fallback: { hour: number; minute: number },
): { hour: number; minute: number } {
  const match = /^(\d{1,2}):(\d{2})$/.exec((value ?? '').trim())
  if (!match) return fallback

  const hour = Number(match[1])
  const minute = Number(match[2])
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return fallback
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return fallback

  return { hour, minute }
}

// Normalize a weekday to launchd's 0-6 range (0=Sun). Falls back to Monday.
export function normalizeWeekday(value: number | undefined): number {
  if (!Number.isInteger(value)) return DEFAULT_WEEKLY_DAY
  const day = value as number
  if (day < 0 || day > 6) return DEFAULT_WEEKLY_DAY
  return day
}

// Format an hour/minute pair as a zero-padded "HH:MM" string.
export function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

// Build a cron schedule expression from a polling interval in minutes.
// - < 60 min  -> "*/N * * * *"   (every N minutes)
// - 60 min    -> "0 * * * *"     (top of every hour; preserves legacy default)
// - multiples of 60 -> "0 */H * * *" (every H hours)
// - other >60 values fall back to hourly (cron can't express e.g. every 90 min on one line)
export function buildInstantSchedule(intervalMinutes: number | undefined): string {
  const minutes =
    Number.isFinite(intervalMinutes) && (intervalMinutes as number) > 0
      ? Math.floor(intervalMinutes as number)
      : DEFAULT_INSTANT_INTERVAL_MINUTES

  if (minutes < 60) return `*/${minutes} * * * *`
  if (minutes === 60) return '0 * * * *'
  if (minutes % 60 === 0) return `0 */${minutes / 60} * * *`
  return '0 * * * *'
}

// Human-readable summary of an instant polling interval, for logs and the
// generated CLAUDE.md instructions.
export function describeInstantInterval(intervalMinutes: number | undefined): string {
  const minutes =
    Number.isFinite(intervalMinutes) && (intervalMinutes as number) > 0
      ? Math.floor(intervalMinutes as number)
      : DEFAULT_INSTANT_INTERVAL_MINUTES

  if (minutes < 60) return `${minutes}분마다`
  if (minutes === 60) return '1시간마다'
  if (minutes % 60 === 0) return `${minutes / 60}시간마다`
  return '1시간마다'
}
