
import { useState } from 'react'
import {
  Play,
  RotateCcw,
  ChevronDown,
  Clock,
} from 'lucide-react'
import './TimerPage.css'

type TimerMode = 'Pomodoro' | 'Stopwatch'

function TimerPage() {
  const [mode, setMode] = useState<TimerMode>('Pomodoro')

  return (
    <div className="timer-page">
      <header className="page-header">
        <h1>Timer</h1>
        <p>Focus on what you love.</p>
      </header>

      <div className="timer-container">
        <div className="timer-mode-switch">
          <button
            className={mode === 'Pomodoro' ? 'selected' : ''}
            onClick={() => setMode('Pomodoro')}
          >
            Pomodoro
          </button>

          <button
            className={mode === 'Stopwatch' ? 'selected' : ''}
            onClick={() => setMode('Stopwatch')}
          >
            Stopwatch
          </button>
        </div>

        <div className="timer-display">
          <div className="timer-icon">
            <Clock size={20} />
            <span>
              {mode === 'Pomodoro' ? 'FOCUS SESSION' : 'STOPWATCH'}
            </span>
          </div>

          <div className="timer-time">
            {mode === 'Pomodoro' ? '25:00' : '00:00:00'}
          </div>

          <p>
            {mode === 'Pomodoro'
              ? 'Time to focus on your hobby.'
              : 'Track your time without a preset limit.'}
          </p>
        </div>

        <div className="timer-hobby-select">
          <label htmlFor="hobby-select">Choose a hobby</label>

          <button id="hobby-select" className="hobby-select-button">
            <span>Select a hobby...</span>
            <ChevronDown size={18} />
          </button>
        </div>

        <div className="timer-controls">
          <button className="timer-start-button" disabled>
            <Play size={18} />
            Start
          </button>

          <button className="timer-reset-button" disabled>
            <RotateCcw size={18} />
          </button>
        </div>

        <p className="timer-note">
          Timer functionality will be implemented in Milestone 3.
        </p>
      </div>
    </div>
  )
}

export default TimerPage
