
import { useEffect, useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  ChevronDown,
  Clock,
} from 'lucide-react'
import {
  advancePomodoroPhase,
  createInitialTimerState,
  DEFAULT_POMODORO_SETTINGS,
  getTimerDisplayMs,
  startTimer,
  pauseTimer,
  formatTimerTime,
} from './timerEngine'
import type { TimerMode, TimerState } from './timerEngine'
import './TimerPage.css'

function formatStopwatchTime(milliseconds: number): string {
  const totalSeconds = Math.floor(Math.max(0, milliseconds) / 1000)

  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0'),
  ].join(':')
}

function TimerPage() {
  const [timer, setTimer] = useState<TimerState>(
    () => createInitialTimerState('pomodoro')
  )

  const [displayTime, setDisplayTime] = useState(
    () => getTimerDisplayMs(timer)
  )

  const mode: TimerMode = timer.mode

  useEffect(() => {
    if (timer.status !== 'running') {
      setDisplayTime(getTimerDisplayMs(timer))
      return
    }

    const interval = window.setInterval(() => {
      const currentTime = getTimerDisplayMs(timer)

      setDisplayTime(currentTime)

      if (timer.mode === 'pomodoro' && currentTime <= 0) {
        setTimer(
          advancePomodoroPhase(
            timer,
            DEFAULT_POMODORO_SETTINGS,
            Date.now(),
          )
        )
      }
    }, 250)

    return () => window.clearInterval(interval)
  }, [timer])

  function handleModeChange(nextMode: TimerMode) {
    if (timer.status !== 'idle') return

    const nextTimer = createInitialTimerState(nextMode)
    setTimer(nextTimer)
    setDisplayTime(getTimerDisplayMs(nextTimer))
  }

  function handleStartPause() {
    const nextTimer =
      timer.status === 'running'
        ? pauseTimer(timer)
        : startTimer(timer)

    setTimer(nextTimer)
    setDisplayTime(getTimerDisplayMs(nextTimer))
  }

  function handleReset() {
    const nextTimer = createInitialTimerState(mode)
    setTimer(nextTimer)
    setDisplayTime(getTimerDisplayMs(nextTimer))
  }

  const formattedTime =
    mode === 'pomodoro'
      ? formatTimerTime(displayTime)
      : formatStopwatchTime(displayTime)

  const phaseLabel =
    timer.phase === 'focus'
      ? 'FOCUS SESSION'
      : timer.phase === 'shortBreak'
        ? 'SHORT BREAK'
        : 'LONG BREAK'

  const phaseDescription =
    timer.phase === 'focus'
      ? 'Time to focus on your hobby.'
      : timer.phase === 'shortBreak'
        ? 'Take a short break and recharge.'
        : 'Take a longer break. You earned it.'

  return (
    <div className="timer-page">
      <header className="page-header">
        <h1>Timer</h1>
        <p>Focus on what you love.</p>
      </header>

      <div className="timer-container">
        <div className="timer-mode-switch">
          <button
            className={mode === 'pomodoro' ? 'selected' : ''}
            onClick={() => handleModeChange('pomodoro')}
            disabled={timer.status !== 'idle'}
          >
            Pomodoro
          </button>

          <button
            className={mode === 'stopwatch' ? 'selected' : ''}
            onClick={() => handleModeChange('stopwatch')}
            disabled={timer.status !== 'idle'}
          >
            Stopwatch
          </button>
        </div>

        <div className="timer-display">
          <div className="timer-icon">
            <Clock size={20} />
            <span>
              {mode === 'pomodoro' ? phaseLabel : 'STOPWATCH'}
            </span>
          </div>

          <div className="timer-time">
            {formattedTime}
          </div>

          <p>
            {mode === 'pomodoro'
              ? phaseDescription
              : 'Track your time without a preset limit.'}
          </p>

          {mode === 'pomodoro' && (
            <p className="timer-note">
              Completed focus sessions: {timer.completedFocusSessions}
            </p>
          )}
        </div>

        <div className="timer-hobby-select">
          <label htmlFor="hobby-select">Choose a hobby</label>

          <button
            id="hobby-select"
            className="hobby-select-button"
            disabled
          >
            <span>Select a hobby...</span>
            <ChevronDown size={18} />
          </button>
        </div>

        <div className="timer-controls">
          <button
            className="timer-start-button"
            onClick={handleStartPause}
          >
            {timer.status === 'running' ? (
              <>
                <Pause size={18} />
                Pause
              </>
            ) : (
              <>
                <Play size={18} />
                {timer.status === 'paused' ? 'Resume' : 'Start'}
              </>
            )}
          </button>

          <button
            className="timer-reset-button"
            onClick={handleReset}
            disabled={
              timer.status === 'idle' &&
              displayTime === timer.durationMs
            }
            aria-label="Reset timer"
            title="Reset timer"
          >
            <RotateCcw size={18} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default TimerPage
