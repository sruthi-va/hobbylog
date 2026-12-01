
import { useEffect, useState } from 'react'
import {
  Play,
  Pause,
  RotateCcw,
  ChevronDown,
  Clock,
} from 'lucide-react'
import {
  createInitialTimerState,
  getTimerDisplayMs,
  startTimer,
  pauseTimer,
  resetTimer,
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

      // For now, stop the countdown when it reaches zero.
      // Automatic Pomodoro transitions will be added next.
      if (timer.mode === 'pomodoro' && currentTime <= 0) {
        setTimer((current) => ({
          ...current,
          status: 'idle',
          remainingMs: 0,
          startedAt: null,
          endsAt: null,
        }))
      }
    }, 250)

    return () => window.clearInterval(interval)
  }, [timer])

  function handleModeChange(nextMode: TimerMode) {
    if (timer.status !== 'idle') return

    setTimer(createInitialTimerState(nextMode))
  }

  function handleStartPause() {
    if (timer.status === 'running') {
      setTimer(pauseTimer(timer))
    } else {
      setTimer(startTimer(timer))
    }
  }

  function handleReset() {
    setTimer(createInitialTimerState(mode))
  }

  const formattedTime =
    mode === 'pomodoro'
      ? formatTimerTime(displayTime)
      : formatStopwatchTime(displayTime)

  const isComplete =
    mode === 'pomodoro' &&
    timer.status === 'idle' &&
    timer.remainingMs === 0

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
              {mode === 'pomodoro'
                ? 'FOCUS SESSION'
                : 'STOPWATCH'}
            </span>
          </div>

          <div className="timer-time">
            {formattedTime}
          </div>

          <p>
            {isComplete
              ? 'Focus session complete!'
              : timer.status === 'paused'
                ? 'Timer paused.'
                : mode === 'pomodoro'
                  ? 'Time to focus on your hobby.'
                  : 'Track your time without a preset limit.'}
          </p>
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
            disabled={isComplete}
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
              displayTime ===
                (mode === 'pomodoro' ? 25 * 60 * 1000 : 0)
            }
            aria-label="Reset timer"
            title="Reset timer"
          >
            <RotateCcw size={18} />
          </button>
        </div>

        {isComplete && (
          <p className="timer-note">
            Your focus timer has reached zero. Automatic break transitions are coming next.
          </p>
        )}
      </div>
    </div>
  )
}

export default TimerPage
