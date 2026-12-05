
import { describe, expect, it } from 'vitest'
import type { Session } from '../../types/session'
import {
  aggregateDailyActivity,
  buildDailyActivity,
  generateYearDates,
  getActivityIntensity,
} from './heatmapUtils'

function createSession(
  overrides: Partial<Session> = {},
): Session {
  return {
    id: 'session-1',
    hobbyId: 'hobby-1',
    mode: 'stopwatch',
    startedAt: '2026-06-15T10:00:00',
    endedAt: '2026-06-15T11:00:00',
    durationSeconds: 3600,
    notes: '',
    ...overrides,
  }
}

describe('generateYearDates', () => {
  it('generates 365 days for a regular year', () => {
    const dates = generateYearDates(2025)

    expect(dates).toHaveLength(365)
    expect(dates[0].date).toBe('2025-01-01')
    expect(dates[364].date).toBe('2025-12-31')
  })

  it('generates 366 days for a leap year', () => {
    const dates = generateYearDates(2024)

    expect(dates).toHaveLength(366)
    expect(dates.some((date) => date.date === '2024-02-29')).toBe(true)
  })

  it('generates correct calendar information', () => {
    const dates = generateYearDates(2026)
    const januaryFirst = dates[0]

    expect(januaryFirst.year).toBe(2026)
    expect(januaryFirst.month).toBe(0)
    expect(januaryFirst.day).toBe(1)
    expect(januaryFirst.weekday).toBe(4)
  })
})

describe('aggregateDailyActivity', () => {
  it('assigns a session to the correct day', () => {
    const sessions = [createSession()]

    const totals = aggregateDailyActivity(sessions, 2026)

    expect(totals.get('2026-06-15')).toBe(3600)
  })

  it('combines multiple sessions on the same day', () => {
    const sessions = [
      createSession({ id: '1', durationSeconds: 3600 }),
      createSession({
        id: '2',
        startedAt: '2026-06-15T13:00:00',
        endedAt: '2026-06-15T14:30:00',
        durationSeconds: 5400,
      }),
    ]

    const totals = aggregateDailyActivity(sessions, 2026)

    expect(totals.get('2026-06-15')).toBe(9000)
  })

  it('splits sessions crossing midnight across two days', () => {
    const sessions = [
      createSession({
        startedAt: '2026-06-15T23:00:00',
        endedAt: '2026-06-16T01:00:00',
        durationSeconds: 7200,
      }),
    ]

    const totals = aggregateDailyActivity(sessions, 2026)

    expect(totals.get('2026-06-15')).toBe(3600)
    expect(totals.get('2026-06-16')).toBe(3600)
  })

  it('only includes the portion of a session inside the requested year', () => {
    const sessions = [
      createSession({
        startedAt: '2025-12-31T23:00:00',
        endedAt: '2026-01-01T01:00:00',
        durationSeconds: 7200,
      }),
    ]

    const totals = aggregateDailyActivity(sessions, 2026)

    expect(totals.size).toBe(1)
    expect(totals.get('2026-01-01')).toBe(3600)
  })

  it('filters activity by hobby', () => {
    const sessions = [
      createSession({ hobbyId: 'hobby-1' }),
      createSession({
        id: '2',
        hobbyId: 'hobby-2',
        durationSeconds: 7200,
      }),
    ]

    const totals = aggregateDailyActivity(
      sessions,
      2026,
      'hobby-1',
    )

    expect(totals.get('2026-06-15')).toBe(3600)
  })

  it('ignores invalid timestamps', () => {
    const sessions = [
      createSession({
        startedAt: 'invalid-date',
      }),
    ]

    const totals = aggregateDailyActivity(sessions, 2026)

    expect(totals.size).toBe(0)
  })

  it('ignores sessions with end times before start times', () => {
    const sessions = [
      createSession({
        startedAt: '2026-06-15T12:00:00',
        endedAt: '2026-06-15T10:00:00',
      }),
    ]

    const totals = aggregateDailyActivity(sessions, 2026)

    expect(totals.size).toBe(0)
  })
})

describe('getActivityIntensity', () => {
  it('returns zero for days with no activity', () => {
    expect(getActivityIntensity(0, 1000)).toBe(0)
  })

  it('returns zero when there is no maximum activity', () => {
    expect(getActivityIntensity(100, 0)).toBe(0)
  })

  it('calculates intensity levels correctly', () => {
    expect(getActivityIntensity(25, 100)).toBe(1)
    expect(getActivityIntensity(50, 100)).toBe(2)
    expect(getActivityIntensity(75, 100)).toBe(3)
    expect(getActivityIntensity(100, 100)).toBe(4)
  })
})

describe('buildDailyActivity', () => {
  it('includes inactive days with zero activity', () => {
    const dates = generateYearDates(2026).slice(0, 3)

    const totals = new Map<string, number>([
      ['2026-01-01', 3600],
    ])

    const activity = buildDailyActivity(dates, totals)

    expect(activity).toHaveLength(3)
    expect(activity[0].durationSeconds).toBe(3600)
    expect(activity[1].durationSeconds).toBe(0)
    expect(activity[2].durationSeconds).toBe(0)
    expect(activity[1].intensity).toBe(0)
  })

  it('uses local calendar dates for timestamps with timezone offsets', () => {
    const sessions = [
      createSession({
        startedAt: '2026-06-15T23:00:00-07:00',
        endedAt: '2026-06-16T01:00:00-07:00',
        durationSeconds: 7200,
      }),
    ]

    const totals = aggregateDailyActivity(sessions, 2026)

    expect(totals.get('2026-06-15')).toBe(3600)
    expect(totals.get('2026-06-16')).toBe(3600)
  })

  it('handles the spring daylight-saving transition', () => {
    const sessions = [
      createSession({
        startedAt: '2026-03-08T01:00:00-08:00',
        endedAt: '2026-03-08T04:00:00-07:00',
        durationSeconds: 7200,
      }),
    ]

    const totals = aggregateDailyActivity(sessions, 2026)

    expect(totals.get('2026-03-08')).toBe(7200)
  })

  it('handles the fall daylight-saving transition', () => {
    const sessions = [
      createSession({
        startedAt: '2026-11-01T00:00:00-07:00',
        endedAt: '2026-11-01T03:00:00-08:00',
        durationSeconds: 14400,
      }),
    ]

    const totals = aggregateDailyActivity(sessions, 2026)

    expect(totals.get('2026-11-01')).toBe(14400)
  })
  
})
