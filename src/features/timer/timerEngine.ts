
export type TimerMode = 'pomodoro' | 'stopwatch'

export type TimerStatus = 'idle' | 'running' | 'paused'

export type PomodoroPhase = 'focus' | 'shortBreak' | 'longBreak'

export interface PomodoroSettings {
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  sessionsUntilLongBreak: number
}

export interface TimerState {
  mode: TimerMode
  status: TimerStatus
  phase: PomodoroPhase

  // Duration and remaining time are stored in milliseconds.
  durationMs: number
  remainingMs: number

  // Stopwatch time accumulated before the current run.
  accumulatedMs: number

  // Timestamps used to calculate time accurately.
  startedAt: number | null
  endsAt: number | null

  // Number of completed focus sessions.
  completedFocusSessions: number

  // The hobby associated with this timer.
  hobbyId: string | null
}

export const DEFAULT_POMODORO_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsUntilLongBreak: 4,
}

export function createInitialTimerState(
  mode: TimerMode = 'pomodoro',
  settings: PomodoroSettings = DEFAULT_POMODORO_SETTINGS,
): TimerState {
  const durationMs = settings.focusMinutes * 60 * 1000

  return {
    mode,
    status: 'idle',
    phase: 'focus',
    durationMs,
    remainingMs: durationMs,
    accumulatedMs: 0,
    startedAt: null,
    endsAt: null,
    completedFocusSessions: 0,
    hobbyId: null,
  }
}

export function getTimerDisplayMs(
  state: TimerState,
  now: number = Date.now(),
): number {
  if (state.mode === 'stopwatch') {
    if (state.status !== 'running' || state.startedAt === null) {
      return state.accumulatedMs
    }

    return state.accumulatedMs + Math.max(0, now - state.startedAt)
  }

  if (state.status !== 'running' || state.endsAt === null) {
    return state.remainingMs
  }

  return Math.max(0, state.endsAt - now)
}

export function startTimer(
  state: TimerState,
  now: number = Date.now(),
): TimerState {
  if (state.status === 'running') {
    return state
  }

  if (state.mode === 'stopwatch') {
    return {
      ...state,
      status: 'running',
      startedAt: now,
      endsAt: null,
    }
  }

  if (state.remainingMs <= 0) {
    return state
  }

  return {
    ...state,
    status: 'running',
    startedAt: now,
    endsAt: now + state.remainingMs,
  }
}

export function pauseTimer(
  state: TimerState,
  now: number = Date.now(),
): TimerState {
  if (state.status !== 'running') {
    return state
  }

  if (state.mode === 'stopwatch') {
    return {
      ...state,
      status: 'paused',
      accumulatedMs: getTimerDisplayMs(state, now),
      startedAt: null,
      endsAt: null,
    }
  }

  const remainingMs = getTimerDisplayMs(state, now)

  return {
    ...state,
    status: 'paused',
    remainingMs,
    startedAt: null,
    endsAt: null,
  }
}

export function resumeTimer(
  state: TimerState,
  now: number = Date.now(),
): TimerState {
  if (state.status !== 'paused') {
    return state
  }

  return startTimer(state, now)
}

export function resetTimer(
  state: TimerState,
  settings: PomodoroSettings = DEFAULT_POMODORO_SETTINGS,
): TimerState {
  const durationMs =
    state.mode === 'stopwatch'
      ? 0
      : getPhaseDurationMs(state.phase, settings)

  return {
    ...state,
    status: 'idle',
    durationMs,
    remainingMs: durationMs,
    accumulatedMs: 0,
    startedAt: null,
    endsAt: null,
    hobbyId: null,
  }
}

export function stopTimer(
  state: TimerState,
  settings: PomodoroSettings = DEFAULT_POMODORO_SETTINGS,
): TimerState {
  return {
    ...createInitialTimerState(state.mode, settings),
    completedFocusSessions: state.completedFocusSessions,
  }
}

export function getPhaseDurationMs(
  phase: PomodoroPhase,
  settings: PomodoroSettings = DEFAULT_POMODORO_SETTINGS,
): number {
  switch (phase) {
    case 'focus':
      return settings.focusMinutes * 60 * 1000

    case 'shortBreak':
      return settings.shortBreakMinutes * 60 * 1000

    case 'longBreak':
      return settings.longBreakMinutes * 60 * 1000
  }
}

export function formatTimerTime(milliseconds: number): string {
  const totalSeconds = Math.floor(Math.max(0, milliseconds) / 1000)

  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) {
    return [
      String(hours).padStart(2, '0'),
      String(minutes).padStart(2, '0'),
      String(seconds).padStart(2, '0'),
    ].join(':')
  }

  return [
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0'),
  ].join(':')
}
