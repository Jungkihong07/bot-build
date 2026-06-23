import { describe, expect, it } from 'vitest'
import {
  parseHHMM,
  normalizeWeekday,
  formatTime,
  buildInstantSchedule,
  describeInstantInterval,
} from '../../lib/schedule'

describe('parseHHMM', () => {
  const fallback = { hour: 7, minute: 0 }

  it('parses a valid HH:MM string', () => {
    expect(parseHHMM('09:30', fallback)).toEqual({ hour: 9, minute: 30 })
  })

  it('parses single-digit hour', () => {
    expect(parseHHMM('9:05', fallback)).toEqual({ hour: 9, minute: 5 })
  })

  it('falls back on empty/undefined', () => {
    expect(parseHHMM(undefined, fallback)).toEqual(fallback)
    expect(parseHHMM('', fallback)).toEqual(fallback)
    expect(parseHHMM('   ', fallback)).toEqual(fallback)
  })

  it('falls back on out-of-range or malformed values', () => {
    expect(parseHHMM('24:00', fallback)).toEqual(fallback)
    expect(parseHHMM('12:60', fallback)).toEqual(fallback)
    expect(parseHHMM('noon', fallback)).toEqual(fallback)
    expect(parseHHMM('9', fallback)).toEqual(fallback)
  })
})

describe('normalizeWeekday', () => {
  it('keeps valid 0-6 values', () => {
    expect(normalizeWeekday(0)).toBe(0)
    expect(normalizeWeekday(6)).toBe(6)
  })

  it('defaults to Monday (1) for invalid input', () => {
    expect(normalizeWeekday(undefined)).toBe(1)
    expect(normalizeWeekday(7)).toBe(1)
    expect(normalizeWeekday(-1)).toBe(1)
  })
})

describe('formatTime', () => {
  it('zero-pads hour and minute', () => {
    expect(formatTime(7, 0)).toBe('07:00')
    expect(formatTime(13, 5)).toBe('13:05')
  })
})

describe('buildInstantSchedule', () => {
  it('uses */N for sub-hour intervals', () => {
    expect(buildInstantSchedule(15)).toBe('*/15 * * * *')
    expect(buildInstantSchedule(30)).toBe('*/30 * * * *')
  })

  it('keeps the legacy hourly expression for 60 / default', () => {
    expect(buildInstantSchedule(60)).toBe('0 * * * *')
    expect(buildInstantSchedule(undefined)).toBe('0 * * * *')
    expect(buildInstantSchedule(0)).toBe('0 * * * *')
  })

  it('uses 0 */H for whole-hour multiples', () => {
    expect(buildInstantSchedule(120)).toBe('0 */2 * * *')
    expect(buildInstantSchedule(360)).toBe('0 */6 * * *')
  })

  it('falls back to hourly for non-divisible >60 values', () => {
    expect(buildInstantSchedule(90)).toBe('0 * * * *')
  })
})

describe('describeInstantInterval', () => {
  it('describes minute and hour intervals in Korean', () => {
    expect(describeInstantInterval(15)).toBe('15분마다')
    expect(describeInstantInterval(60)).toBe('1시간마다')
    expect(describeInstantInterval(120)).toBe('2시간마다')
    expect(describeInstantInterval(undefined)).toBe('1시간마다')
  })
})
