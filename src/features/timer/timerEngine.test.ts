
import { describe, expect, it } from 'vitest'
import {
  advancePomodoroPhase,
  createInitialTimerState,
  formatTimerTime,
  getTimerDisplayMs,
  pauseTimer,
  skipBreakToFocus,
  startManualBreak,
  startTimer,
} from './timerEngine'

describe('createInitialTimerState', () => {
  it('creates an idle Pomodoro timer with default settings', () => {
    const state = createInitialTimerState()

    expect(state.mode).toBe('pomodoro')
    expect(state.status).toBe('idle')
    expect(state.remainingMs).toBe(25 * 60 * 1000)
    expect(state.phase).toBe('focus')
  })

  it('creates an idle stopwatch', () => {
    const state = createInitialTimerState('stopwatch')

    expect(state.mode).toBe('stopwatch')
    expect(state.status).toBe('idle')
    expect(state.accumulatedMs).toBe(0)
  })
})

describe('getTimerDisplayMs', () => {
  it('calculates remaining Pomodoro time', () => {
    const state = createInitialTimerState()
    const runningState = startTimer(state, 1000)

    expect(getTimerDisplayMs(runningState, 6000)).toBe(
      25 * 60 * 1000 - 5000,
    )
  })

  it('never returns negative time for an expired Pomodoro', () => {
    const state = startTimer(createInitialTimerState(), 1000)

    expect(getTimerDisplayMs(state, 30 * 60 * 1000)).toBe(0)
  })

  it('calculates elapsed stopwatch time', () => {
    const state = createInitialTimerState('stopwatch')
    const runningState = startTimer(state, 1000)

    expect(getTimerDisplayMs(runningState, 11000)).toBe(10000)
  })

  it('includes previously accumulated time in a stopwatch', () => {
    const state = {
      ...createInitialTimerState('stopwatch'),
      accumulatedMs: 5000,
    }
    const runningState = startTimer(state, 1000)

    expect(getTimerDisplayMs(runningState, 6000)).toBe(10000)
  })
})

describe('pauseTimer', () => {
  it('preserves the remaining time when pausing a Pomodoro', () => {
    const state = startTimer(createInitialTimerState(), 1000)
    const pausedState = pauseTimer(state, 6000)

    expect(pausedState.status).toBe('paused')
    expect(pausedState.remainingMs).toBe(25 * 60 * 1000 - 5000)
    expect(pausedState.endsAt).toBeNull()
  })

  it('accumulates elapsed time when pausing a stopwatch', () => {
    const state = startTimer(
      createInitialTimerState('stopwatch'),
      1000,
    )
    const pausedState = pauseTimer(state, 11000)

    expect(pausedState.status).toBe('paused')
    expect(pausedState.accumulatedMs).toBe(10000)
    expect(pausedState.startedAt).toBeNull()
  })
})

describe('formatTimerTime', () => {
  it('formats minutes and seconds', () => {
    expect(formatTimerTime(125000)).toBe('02:05')
  })

  it('formats hours, minutes, and seconds', () => {
    expect(formatTimerTime(3661000)).toBe('01:01:01')
  })

  it('pads single-digit values with zeros', () => {
    expect(formatTimerTime(5000)).toBe('00:05')
  })

  it('treats negative time as zero', () => {
    expect(formatTimerTime(-5000)).toBe('00:00')
  })
})

describe('advancePomodoroPhase', () => {
  it('moves from focus to a short break', () => {
    const state = createInitialTimerState()
    const nextState = advancePomodoroPhase(state, undefined, 1000)

    expect(nextState.phase).toBe('shortBreak')
    expect(nextState.status).toBe('running')
    expect(nextState.durationMs).toBe(5 * 60 * 1000)
    expect(nextState.endsAt).toBe(301000)
    expect(nextState.completedFocusSessions).toBe(1)
  })

  it('moves to a long break after four completed focus sessions', () => {
    const state = {
      ...createInitialTimerState(),
      completedFocusSessions: 3,
    }

    const nextState = advancePomodoroPhase(state, undefined, 1000)

    expect(nextState.phase).toBe('longBreak')
    expect(nextState.durationMs).toBe(15 * 60 * 1000)
    expect(nextState.completedFocusSessions).toBe(4)
  })

  it('moves from a break back to focus', () => {
    const state = {
      ...createInitialTimerState(),
      phase: 'shortBreak' as const,
      durationMs: 5 * 60 * 1000,
      remainingMs: 0,
    }

    const nextState = advancePomodoroPhase(state, undefined, 1000)

    expect(nextState.phase).toBe('focus')
    expect(nextState.durationMs).toBe(25 * 60 * 1000)
    expect(nextState.completedFocusSessions).toBe(0)
  })

  it('does not advance a stopwatch', () => {
    const state = createInitialTimerState('stopwatch')
    const nextState = advancePomodoroPhase(state, undefined, 1000)

    expect(nextState).toBe(state)
  })
})

describe('startManualBreak', () => {
  it('starts a short break from focus', () => {
    const state = createInitialTimerState()
    const nextState = startManualBreak(state, undefined, 1000)

    expect(nextState.phase).toBe('shortBreak')
    expect(nextState.status).toBe('running')
    expect(nextState.remainingMs).toBe(5 * 60 * 1000)
    expect(nextState.hobbyId).toBeNull()
  })

  it('does not start another break when already on a break', () => {
    const state = {
      ...createInitialTimerState(),
      phase: 'shortBreak' as const,
    }

    expect(startManualBreak(state)).toBe(state)
  })
})

describe('skipBreakToFocus', () => {
  it('skips a break and returns to idle focus', () => {
    const state = {
      ...createInitialTimerState(),
      phase: 'shortBreak' as const,
      durationMs: 5 * 60 * 1000,
      remainingMs: 120000,
    }

    const nextState = skipBreakToFocus(state)

    expect(nextState.phase).toBe('focus')
    expect(nextState.status).toBe('idle')
    expect(nextState.remainingMs).toBe(25 * 60 * 1000)
    expect(nextState.endsAt).toBeNull()
  })

  it('does not skip when already in focus', () => {
    const state = createInitialTimerState()

    expect(skipBreakToFocus(state)).toBe(state)
  })
})
