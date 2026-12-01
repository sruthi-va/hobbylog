
import { getDatabase, initializeDatabase } from '../../lib/database'
import type {
  PomodoroSettings,
  TimerState,
} from './timerEngine'

export interface PersistedTimerState {
  timer: TimerState
  settings: PomodoroSettings
  selectedHobbyId: string
  sessionStartedAt: number | null
}

interface TimerStateRow {
  state_json: string
  saved_at: string
}

function isPersistedTimerState(
  value: unknown,
): value is PersistedTimerState {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const saved = value as Record<string, unknown>
  const timer = saved.timer as Record<string, unknown> | undefined
  const settings = saved.settings as Record<string, unknown> | undefined

  if (!timer || !settings) {
    return false
  }

  return (
    (timer.mode === 'pomodoro' || timer.mode === 'stopwatch') &&
    (timer.status === 'idle' ||
      timer.status === 'running' ||
      timer.status === 'paused') &&
    (timer.phase === 'focus' ||
      timer.phase === 'shortBreak' ||
      timer.phase === 'longBreak') &&
    typeof timer.durationMs === 'number' &&
    typeof timer.remainingMs === 'number' &&
    typeof timer.accumulatedMs === 'number' &&
    typeof timer.completedFocusSessions === 'number' &&
    (typeof timer.hobbyId === 'string' || timer.hobbyId === null) &&
    (typeof timer.startedAt === 'number' || timer.startedAt === null) &&
    (typeof timer.endsAt === 'number' || timer.endsAt === null) &&
    typeof settings.focusMinutes === 'number' &&
    typeof settings.shortBreakMinutes === 'number' &&
    typeof settings.longBreakMinutes === 'number' &&
    typeof settings.sessionsUntilLongBreak === 'number' &&
    typeof saved.selectedHobbyId === 'string' &&
    (typeof saved.sessionStartedAt === 'number' ||
      saved.sessionStartedAt === null)
  )
}

export async function saveTimerState(
  state: PersistedTimerState,
): Promise<void> {
  await initializeDatabase()

  const db = await getDatabase()

  await db.execute(
    `INSERT INTO timer_state (id, state_json, saved_at)
     VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       state_json = excluded.state_json,
       saved_at = excluded.saved_at`,
    [
      JSON.stringify(state),
      new Date().toISOString(),
    ],
  )
}

export async function getSavedTimerState(): Promise<PersistedTimerState | null> {
  await initializeDatabase()

  const db = await getDatabase()

  const rows = await db.select<TimerStateRow[]>(
    'SELECT state_json, saved_at FROM timer_state WHERE id = 1',
  )

  if (rows.length === 0) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(rows[0].state_json)

    if (!isPersistedTimerState(parsed)) {
      console.error('Saved timer state has an invalid format.')
      return null
    }

    return parsed
  } catch (error) {
    console.error('Failed to read saved timer state:', error)
    return null
  }
}

export async function clearSavedTimerState(): Promise<void> {
  await initializeDatabase()

  const db = await getDatabase()

  await db.execute(
    'DELETE FROM timer_state WHERE id = 1',
  )
}
