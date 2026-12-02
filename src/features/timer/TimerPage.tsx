
import { useEffect, useRef, useState } from 'react'
import { getActiveHobbies } from '../hobbies/hobbyService'
import type { Hobby } from '../../types/hobby'
import { createSession } from './sessionService'
import {
  getSavedTimerState,
  saveTimerState,
} from './timerStateService'
import {
  Play,
  Pause,
  RotateCcw,
  Clock,
  Settings2,
  Coffee,
  SkipForward,
} from 'lucide-react'
import {
  advancePomodoroPhase,
  createInitialTimerState,
  DEFAULT_POMODORO_SETTINGS,
  getPhaseDurationMs,
  getTimerDisplayMs,
  startManualBreak,
  startTimer,
  pauseTimer,
  skipBreakToFocus,
  formatTimerTime,
} from './timerEngine'
import type {
  PomodoroSettings,
  TimerMode,
  TimerState,
} from './timerEngine'
import './TimerPage.css'
import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from '@tauri-apps/plugin-notification'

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
  const [settings, setSettings] = useState<PomodoroSettings>(
    DEFAULT_POMODORO_SETTINGS
  )

  const [timer, setTimer] = useState<TimerState>(
    () => createInitialTimerState('pomodoro', DEFAULT_POMODORO_SETTINGS)
  )

  const [displayTime, setDisplayTime] = useState(
    () => getTimerDisplayMs(timer)
  )

  const [hobbies, setHobbies] = useState<Hobby[]>([])
  const [selectedHobbyId, setSelectedHobbyId] = useState('')
  const [hasRestoredTimer, setHasRestoredTimer] = useState(false)
  const sessionStartedAtRef = useRef<number | null>(null)

  const mode: TimerMode = timer.mode

  // Load active hobbies from the database.
  useEffect(() => {
    let cancelled = false

    async function loadHobbies() {
      try {
        const activeHobbies = await getActiveHobbies()

        if (!cancelled) {
          setHobbies(activeHobbies)
        }
      } catch (error) {
        console.error('Failed to load hobbies:', error)
      }
    }

    loadHobbies()

    return () => {
      cancelled = true
    }
  }, [])


  // Restore the saved timer when the app opens.
  useEffect(() => {
    let cancelled = false

    async function restoreTimer() {
      try {
        const savedState = await getSavedTimerState()

        if (cancelled) return

        if (savedState) {
          setSettings(savedState.settings)
          setTimer(savedState.timer)
          setSelectedHobbyId(savedState.selectedHobbyId)
          sessionStartedAtRef.current = savedState.sessionStartedAt
          setDisplayTime(getTimerDisplayMs(savedState.timer))
        }
      } catch (error) {
        console.error('Failed to restore timer:', error)
      } finally {
        if (!cancelled) {
          setHasRestoredTimer(true)
        }
      }
    }

    void restoreTimer()

    return () => {
      cancelled = true
    }
  }, [])


  // Save timer state whenever its important values change.
  useEffect(() => {
    if (!hasRestoredTimer) return

    void saveTimerState({
      timer,
      settings,
      selectedHobbyId,
      sessionStartedAt: sessionStartedAtRef.current,
    }).catch((error) => {
      console.error('Failed to persist timer state:', error)
    })
  }, [timer, settings, selectedHobbyId, hasRestoredTimer])


  // Update the timer and handle Pomodoro phase transitions.
  useEffect(() => {
    if (timer.status !== 'running') {
      setDisplayTime(getTimerDisplayMs(timer))
      return
    }

    let phaseCompleted = false

    const interval = window.setInterval(() => {
      const currentTime = getTimerDisplayMs(timer)

      setDisplayTime(currentTime)

      if (
        timer.mode === 'pomodoro' &&
        currentTime <= 0 &&
        !phaseCompleted
      ) {
        phaseCompleted = true

        const now = Date.now()

        // Save the completed focus session, never the break.
        if (timer.phase === 'focus') {
          const sessionStartedAt = sessionStartedAtRef.current

          if (sessionStartedAt !== null && timer.hobbyId) {
            void saveTrackedSession(
              timer.hobbyId,
              'pomodoro',
              sessionStartedAt,
              now,
              timer.durationMs,
            )
          }

          sessionStartedAtRef.current = null
        }

        const advancedTimer = advancePomodoroPhase(
          timer,
          settings,
          now
        )

        const nextTimer = {
          ...advancedTimer,
          hobbyId:
            advancedTimer.phase === 'focus'
              ? selectedHobbyId
              : null,
        }

        // The next focus phase starts automatically.
        if (nextTimer.phase === 'focus') {
          sessionStartedAtRef.current = now
        }

        setTimer(nextTimer)

        const notificationTitle =
          nextTimer.phase === 'focus'
            ? 'Break finished!'
            : 'Focus session complete!'

        const notificationBody =
          nextTimer.phase === 'focus'
            ? 'Time to get back to your hobby.'
            : nextTimer.phase === 'longBreak'
              ? 'Great work! Take a longer break.'
              : 'Great work! Take a short break.'

        sendNotification({
          title: notificationTitle,
          body: notificationBody,
        })
      }
    }, 250)

    return () => window.clearInterval(interval)
  }, [timer, settings, selectedHobbyId])

  function handleModeChange(nextMode: TimerMode) {
    if (timer.status !== 'idle') return

    const nextTimer = createInitialTimerState(nextMode, settings)
    setTimer(nextTimer)
    setDisplayTime(getTimerDisplayMs(nextTimer))
  }

  async function saveTrackedSession(
    hobbyId: string,
    sessionMode: TimerMode,
    startedAt: number,
    endedAt: number,
    durationMs: number,
  ) {
    if (!hobbyId || durationMs < 1000) {
      return
    }

    try {
      await createSession({
        hobbyId,
        mode: sessionMode,
        startedAt: new Date(startedAt).toISOString(),
        endedAt: new Date(endedAt).toISOString(),
        durationMs,
      })

      console.log('Session saved successfully.')
    } catch (error) {
      console.error('Failed to save session:', error)
    }
  }

  async function handleStartPause() {
    const isStarting = timer.status !== 'running'

    if (isStarting && !selectedHobbyId) {
      return
    }

    if (isStarting && timer.mode === 'pomodoro') {
      let permissionGranted = await isPermissionGranted()

      if (!permissionGranted) {
        const permission = await requestPermission()
        permissionGranted = permission === 'granted'
      }

      if (!permissionGranted) {
        console.warn('Desktop notification permission was not granted.')
      }
    }

    if (
      isStarting &&
      timer.status === 'idle' &&
      (timer.mode === 'stopwatch' || timer.phase === 'focus')
    ) {
      sessionStartedAtRef.current = Date.now()
    }

    const nextTimer =
      timer.status === 'running'
        ? pauseTimer(timer)
        : startTimer({
            ...timer,
            hobbyId:
              timer.mode === 'stopwatch' || timer.phase === 'focus'
                ? selectedHobbyId
                : null,
          })

    setTimer(nextTimer)
    setDisplayTime(getTimerDisplayMs(nextTimer))
  }


  function handleReset() {
    const now = Date.now()
    const sessionStartedAt = sessionStartedAtRef.current

    let trackedMs = 0

    if (timer.mode === 'stopwatch') {
      trackedMs = getTimerDisplayMs(timer)
    } else if (timer.phase === 'focus') {
      trackedMs = Math.max(
        0,
        timer.durationMs - getTimerDisplayMs(timer),
      )
    }

    if (
      sessionStartedAt !== null &&
      timer.hobbyId &&
      trackedMs >= 1000
    ) {
      void saveTrackedSession(
        timer.hobbyId,
        timer.mode,
        sessionStartedAt,
        now,
        trackedMs,
      )
    }

    sessionStartedAtRef.current = null

    const nextTimer = createInitialTimerState(mode, settings)
    setTimer(nextTimer)
    setDisplayTime(getTimerDisplayMs(nextTimer))
  }


  function handleManualBreak() {
    const now = Date.now()

    if (timer.phase === 'focus' && timer.status === 'running') {
      const remainingMs = getTimerDisplayMs(timer)
      const trackedMs = timer.durationMs - remainingMs
      const sessionStartedAt = sessionStartedAtRef.current

      if (sessionStartedAt !== null && timer.hobbyId) {
        void saveTrackedSession(
          timer.hobbyId,
          'pomodoro',
          sessionStartedAt,
          now,
          trackedMs,
        )
      }
    }

    sessionStartedAtRef.current = null

    const nextTimer = startManualBreak(timer, settings)
    setTimer(nextTimer)
    setDisplayTime(getTimerDisplayMs(nextTimer))
  }

  function handleSkipBreak() {
    const nextTimer = skipBreakToFocus(timer, settings)
    setTimer(nextTimer)
    setDisplayTime(getTimerDisplayMs(nextTimer))
  }

  function handleSettingsChange(
    setting: keyof PomodoroSettings,
    value: number,
  ) {
    const nextSettings = {
      ...settings,
      [setting]: value,
    }

    setSettings(nextSettings)

    setTimer((current) => {
      if (current.mode !== 'pomodoro' || current.status !== 'idle') {
        return current
      }

      const durationMs = getPhaseDurationMs(
        current.phase,
        nextSettings,
      )

      return {
        ...current,
        durationMs,
        remainingMs: durationMs,
      }
    })

    setDisplayTime((currentDisplay) => {
      if (timer.mode !== 'pomodoro' || timer.status !== 'idle') {
        return currentDisplay
      }

      return getPhaseDurationMs(timer.phase, nextSettings)
    })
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

          <select
            id="hobby-select"
            className="hobby-select-button"
            value={selectedHobbyId}
            onChange={(event) => setSelectedHobbyId(event.target.value)}
            disabled={timer.status !== 'idle'}
          >
            <option value="">Select a hobby...</option>

            {hobbies.map((hobby) => (
              <option key={hobby.id} value={hobby.id}>
                {hobby.name}
              </option>
            ))}
          </select>

          {hobbies.length === 0 && (
            <p className="timer-note">
              Create a hobby first to start tracking time.
            </p>
          )}
        </div>

        <div className="timer-controls">
          <button
            className="timer-start-button"
            onClick={handleStartPause}
            disabled={timer.status !== 'running' && !selectedHobbyId}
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

        {mode === 'pomodoro' && (
          <div
            style={{
              display: 'flex',
              gap: '10px',
              marginTop: '14px',
            }}
          >
            {timer.phase === 'focus' ? (
              <button
                onClick={handleManualBreak}
                disabled={timer.status === 'paused'}
                style={secondaryButtonStyle}
              >
                <Coffee size={16} />
                Take a break
              </button>
            ) : (
              <button
                onClick={handleSkipBreak}
                style={secondaryButtonStyle}
              >
                <SkipForward size={16} />
                Skip break
              </button>
            )}
          </div>
        )}

        {mode === 'pomodoro' && (
          <details
            style={{
              marginTop: '28px',
              borderTop: '1px solid var(--color-border)',
              paddingTop: '18px',
              textAlign: 'left',
            }}
          >
            <summary
              style={{
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: 'var(--color-text)',
                fontWeight: 500,
                fontSize: '14px',
              }}
            >
              <Settings2 size={17} />
              Pomodoro settings
            </summary>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '18px',
                marginTop: '20px',
              }}
            >
              <label style={{ display: 'grid', gap: '7px' }}>
                <span style={settingLabelStyle}>
                  Focus duration (minutes)
                </span>
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={settings.focusMinutes}
                  onChange={(event) =>
                    handleSettingsChange(
                      'focusMinutes',
                      Math.min(180, Math.max(1, Number(event.target.value) || 1)),
                    )
                  }
                  style={settingInputStyle}
                />
              </label>

              <label style={{ display: 'grid', gap: '7px' }}>
                <span style={settingLabelStyle}>
                  Short break (minutes)
                </span>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={settings.shortBreakMinutes}
                  onChange={(event) =>
                    handleSettingsChange(
                      'shortBreakMinutes',
                      Math.min(60, Math.max(1, Number(event.target.value) || 1)),
                    )
                  }
                  style={settingInputStyle}
                />
              </label>

              <label style={{ display: 'grid', gap: '7px' }}>
                <span style={settingLabelStyle}>
                  Long break (minutes)
                </span>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={settings.longBreakMinutes}
                  onChange={(event) =>
                    handleSettingsChange(
                      'longBreakMinutes',
                      Math.min(120, Math.max(1, Number(event.target.value) || 1)),
                    )
                  }
                  style={settingInputStyle}
                />
              </label>

              <label style={{ display: 'grid', gap: '7px' }}>
                <span style={settingLabelStyle}>
                  Sessions before long break
                </span>
                <input
                  type="number"
                  min="1"
                  max="12"
                  value={settings.sessionsUntilLongBreak}
                  onChange={(event) =>
                    handleSettingsChange(
                      'sessionsUntilLongBreak',
                      Math.min(12, Math.max(1, Number(event.target.value) || 1)),
                    )
                  }
                  style={settingInputStyle}
                />
              </label>
            </div>

            <p
              style={{
                color: 'var(--color-text-muted)',
                fontSize: '12px',
                marginTop: '14px',
              }}
            >
              Settings changes apply to the next phase. An active timer
              keeps its current duration.
            </p>
          </details>
        )}
      </div>
    </div>
  )
}


const settingLabelStyle = {
  fontSize: '13px',
  color: 'var(--color-text-muted)',
}

const settingInputStyle = {
  width: '100%',
  boxSizing: 'border-box' as const,
  padding: '10px 12px',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-background)',
  color: 'var(--color-text)',
  fontSize: '14px',
}

const secondaryButtonStyle = {
  flex: 1,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  gap: '8px',
  padding: '11px 16px',
  borderRadius: '8px',
  border: '1px solid var(--color-border)',
  background: 'var(--color-surface)',
  color: 'var(--color-text)',
  cursor: 'pointer',
  fontSize: '13px',
}

export default TimerPage
