
import { describe, expect, it } from 'vitest'
import {
  createInitialTimerState,
  formatTimerTime,
  getTimerDisplayMs,
  pauseTimer,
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
