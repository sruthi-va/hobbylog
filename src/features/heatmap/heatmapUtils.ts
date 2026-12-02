
import type { Session } from '../../types/session'

export interface DailyActivity {
  date: string
  durationSeconds: number
  intensity: 0 | 1 | 2 | 3 | 4
}

export interface CalendarDay {
  date: string
  year: number
  month: number
  day: number
  weekday: number
}

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function generateYearDates(year: number): CalendarDay[] {
  const dates: CalendarDay[] = []

  const current = new Date(year, 0, 1)
  const lastDay = new Date(year + 1, 0, 1)

  while (current < lastDay) {
    dates.push({
      date: toLocalDateKey(current),
      year: current.getFullYear(),
      month: current.getMonth(),
      day: current.getDate(),
      weekday: current.getDay(),
    })

    current.setDate(current.getDate() + 1)
  }

  return dates
}

export function aggregateDailyActivity(
  sessions: Session[],
  year: number,
  hobbyId?: string,
): Map<string, number> {
  const dailyTotals = new Map<string, number>()

  const yearStart = new Date(year, 0, 1).getTime()
  const yearEnd = new Date(year + 1, 0, 1).getTime()

  for (const session of sessions) {
    if (hobbyId && session.hobbyId !== hobbyId) {
      continue
    }

    const sessionStart = new Date(session.startedAt).getTime()
    const sessionEnd = new Date(session.endedAt).getTime()

    if (
      !Number.isFinite(sessionStart) ||
      !Number.isFinite(sessionEnd) ||
      sessionEnd <= sessionStart
    ) {
      continue
    }

    let dayStart = new Date(
      Math.max(sessionStart, yearStart),
    )

    dayStart.setHours(0, 0, 0, 0)

    while (dayStart.getTime() < sessionEnd && dayStart.getTime() < yearEnd) {
      const nextDay = new Date(dayStart)
      nextDay.setDate(nextDay.getDate() + 1)

      const overlapStart = Math.max(
        sessionStart,
        dayStart.getTime(),
      )

      const overlapEnd = Math.min(
        sessionEnd,
        nextDay.getTime(),
        yearEnd,
      )

      const durationSeconds = Math.floor(
        Math.max(0, overlapEnd - overlapStart) / 1000,
      )

      if (durationSeconds > 0) {
        const dateKey = toLocalDateKey(dayStart)

        dailyTotals.set(
          dateKey,
          (dailyTotals.get(dateKey) ?? 0) + durationSeconds,
        )
      }

      dayStart = nextDay
    }
  }

  return dailyTotals
}

export function getActivityIntensity(
  durationSeconds: number,
  maximumSeconds: number,
): 0 | 1 | 2 | 3 | 4 {
  if (durationSeconds <= 0 || maximumSeconds <= 0) {
    return 0
  }

  const ratio = durationSeconds / maximumSeconds

  if (ratio <= 0.25) return 1
  if (ratio <= 0.5) return 2
  if (ratio <= 0.75) return 3

  return 4
}

export function buildDailyActivity(
  dates: CalendarDay[],
  totals: Map<string, number>,
): DailyActivity[] {
  const maximumSeconds = Math.max(0, ...totals.values())

  return dates.map(({ date }) => {
    const durationSeconds = totals.get(date) ?? 0

    return {
      date,
      durationSeconds,
      intensity: getActivityIntensity(
        durationSeconds,
        maximumSeconds,
      ),
    }
  })
}
