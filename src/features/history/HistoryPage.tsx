
import { useEffect, useState } from 'react'
import {
  History as HistoryIcon,
  Clock,
  CalendarDays,
} from 'lucide-react'
import {
  getSessions,
  createSession,
  updateSession,
  deleteSession,
} from '../timer/sessionService'
import { getAllHobbies } from '../hobbies/hobbyService'

import type { Session } from '../../types/session'
import type { Hobby } from '../../types/hobby'
import './HistoryPage.css'


function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  if (hours === 0) return `${minutes}m`

  return `${hours}h ${String(minutes).padStart(2, '0')}m`
}

function formatSessionDate(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) return 'Unknown date'

  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatSessionTime(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) return '--'

  return date.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}


function toDateTimeLocal(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) return ''

  const offset = date.getTimezoneOffset() * 60000

  return new Date(date.getTime() - offset)
    .toISOString()
    .slice(0, 16)
}


function parseDateTimeInput(value: string): string {
  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) return ''

  return parsed.toISOString()
}



function HistoryPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [hobbies, setHobbies] = useState<Hobby[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [retryCount, setRetryCount] = useState(0)
  const [loadError, setLoadError] = useState('')
  const [selectedHobbyId, setSelectedHobbyId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const invalidDateRange = Boolean(
    startDate && endDate && startDate > endDate,
  )
  const [selectedSession, setSelectedSession] = useState<Session | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const filteredSessions = invalidDateRange
    ? []
    : sessions.filter((session) => {
        const matchesHobby =
          !selectedHobbyId || session.hobbyId === selectedHobbyId

        const date = new Date(session.startedAt)

        if (Number.isNaN(date.getTime())) return false

        const sessionDate = [
          date.getFullYear(),
          String(date.getMonth() + 1).padStart(2, '0'),
          String(date.getDate()).padStart(2, '0'),
        ].join('-')

        const matchesStartDate =
          !startDate || sessionDate >= startDate

        const matchesEndDate =
          !endDate || sessionDate <= endDate

        return (
          matchesHobby &&
          matchesStartDate &&
          matchesEndDate
        )
      })

  const totalTrackedSeconds = filteredSessions.reduce(
    (total, session) => total + session.durationSeconds,
    0,
  )


  const [editDraft, setEditDraft] = useState({
    hobbyId: '',
    mode: 'stopwatch' as Session['mode'],
    startedAt: '',
    endedAt: '',
    notes: '',
  })

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [isCreating, setIsCreating] = useState(false)

  const [createDraft, setCreateDraft] = useState({
    hobbyId: '',
    mode: 'stopwatch' as Session['mode'],
    startedAt: '',
    endedAt: '',
    notes: '',
  })


  function handleStartEditing(session: Session) {
    setEditDraft({
      hobbyId: session.hobbyId,
      mode: session.mode,
      startedAt: toDateTimeLocal(session.startedAt),
      endedAt: toDateTimeLocal(session.endedAt),
      notes: session.notes ?? '',
    })

    setActionError('')
    setIsEditing(true)
  }
  

  async function handleCreateSession() {
    const parsedStart = parseDateTimeInput(createDraft.startedAt)
    const parsedEnd = parseDateTimeInput(createDraft.endedAt)

    const startMs = parsedStart ? Date.parse(parsedStart) : NaN
    const endMs = parsedEnd ? Date.parse(parsedEnd) : NaN

    if (
      !createDraft.hobbyId ||
      !Number.isFinite(startMs) ||
      !Number.isFinite(endMs) ||
      endMs <= startMs
    ) {
      setActionError(
        'Choose a hobby and valid start and end times. End time must be after start time.',
      )
      return
    }

    try {
      setIsCreating(true)
      setActionError('')

      await createSession({
        hobbyId: createDraft.hobbyId,
        mode: createDraft.mode,
        startedAt: new Date(startMs).toISOString(),
        endedAt: new Date(endMs).toISOString(),
        durationMs: endMs - startMs,
        notes: createDraft.notes,
      })

      const refreshedSessions = await getSessions()
      setSessions(refreshedSessions)

      setShowCreateForm(false)
      setCreateDraft({
        hobbyId: '',
        mode: 'stopwatch',
        startedAt: '',
        endedAt: '',
        notes: '',
      })
    } catch (error) {
      console.error('Failed to create manual session:', error)
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to create this session.',
      )
    } finally {
      setIsCreating(false)
    }
  }



  async function handleSaveSession(
    session: Session,
    updates: {
      hobbyId: string
      mode: Session['mode']
      startedAt: string
      endedAt: string
      durationMs: number
      notes: string
    },
  ) {
    try {
      setIsSaving(true)
      setActionError('')

      await updateSession(session.id, updates)

      const refreshedSessions = await getSessions()
      setSessions(refreshedSessions)

      const updatedSession = refreshedSessions.find(
        (item) => item.id === session.id,
      )

      if (updatedSession) {
        setSelectedSession(updatedSession)
      }

      setIsEditing(false)
    } catch (error) {
      console.error('Failed to update session:', error)
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to update this session.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDeleteSession(sessionId: string) {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete this session?',
    )

    if (!confirmed) return

    try {
      setDeletingSessionId(sessionId)
      setActionError('')

      await deleteSession(sessionId)

      setSessions((current) =>
        current.filter((session) => session.id !== sessionId),
      )

      setSelectedSession(null)
      setIsEditing(false)
    } catch (error) {
      console.error('Failed to delete session:', error)
      setActionError(
        error instanceof Error
          ? error.message
          : 'Unable to delete this session.',
      )
    } finally {
      setDeletingSessionId(null)
    }
  }

  function handleExportCsv() {
    const headers = [
      'Hobby',
      'Mode',
      'Start Time',
      'End Time',
      'Duration (Seconds)',
      'Notes',
    ]

    const escapeCsv = (value: string | number) =>
      `"${String(value).replace(/"/g, '""')}"`

    const rows = filteredSessions.map((session) => {
      const hobby = hobbies.find(
        (item) => item.id === session.hobbyId,
      )

      return [
        hobby?.name ?? 'Archived or unknown hobby',
        session.mode,
        session.startedAt,
        session.endedAt,
        session.durationSeconds,
        session.notes ?? '',
      ].map(escapeCsv)
    })

    const csv = [headers.map(escapeCsv).join(','), ...rows.map((row) => row.join(','))]
      .join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `hobbylog-history-${new Date().toISOString().slice(0, 10)}.csv`

    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    let cancelled = false

    async function loadHistory() {
      try {
        setIsLoading(true)
        setLoadError('')

        const [loadedSessions, loadedHobbies] = await Promise.all([
          getSessions(),
          getAllHobbies(),
        ])

        if (!cancelled) {
          setSessions(
            [...loadedSessions].sort(
              (a, b) =>
                new Date(b.startedAt).getTime() -
                new Date(a.startedAt).getTime(),
            ),
          )
          setHobbies(loadedHobbies)
        }
      } catch (error) {
        console.error('Failed to load session history:', error)

        if (!cancelled) {
          setLoadError('Unable to load your session history.')
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadHistory()

    return () => {
      cancelled = true
    }
  }, [retryCount])

  return (
    <div className="history-page">

      <header className="history-header">
        <div>
          <h1>History</h1>
          <p>Review the time you've spent on your hobbies.</p>
        </div>

        <button
          type="button"
          className="history-create-button"
          onClick={() => {
            setActionError('')
            setCreateDraft({
              hobbyId: hobbies.find((hobby) => !hobby.archived)?.id ?? '',
              mode: 'stopwatch',
              startedAt: '',
              endedAt: '',
              notes: '',
            })
            setShowCreateForm(true)
          }}
        >
          + Log session
        </button>
      </header>


      <section className="history-summary">
        <div className="history-stat-card">
          <span>Total tracked</span>
          <strong>{formatDuration(totalTrackedSeconds)}</strong>
        </div>

        <div className="history-stat-card">
          <span>Sessions</span>
          <strong>{sessions.length}</strong>
        </div>
      </section>


      <section className="history-toolbar">
        <div className="history-filter-group">
          <label htmlFor="history-hobby-filter">Hobby</label>
          <select
            id="history-hobby-filter"
            value={selectedHobbyId}
            onChange={(event) => setSelectedHobbyId(event.target.value)}
          >
            <option value="">All hobbies</option>
            {hobbies.map((hobby) => (
              <option key={hobby.id} value={hobby.id}>
                {hobby.name}{hobby.archived ? ' (Archived)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="history-filter-group">
          <label htmlFor="history-start-date">From</label>
          <input
            id="history-start-date"
            type="date"
            value={startDate}
            max={endDate || undefined}
            onChange={(event) => setStartDate(event.target.value)}
          />
        </div>

        <div className="history-filter-group">
          <label htmlFor="history-end-date">To</label>
          <input
            id="history-end-date"
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="history-clear-button"
          onClick={handleExportCsv}
          disabled={filteredSessions.length === 0}
        >
          Export CSV
        </button>

        <button
          type="button"
          className="history-clear-button"
          onClick={() => {
            setSelectedHobbyId('')
            setStartDate('')
            setEndDate('')
          }}
          disabled={!selectedHobbyId && !startDate && !endDate}
        >
          Clear filters
        </button>
      </section>

      {invalidDateRange && (
        <p className="history-filter-error">
          End date must be on or after the start date.
        </p>
      )}


      <section className="history-session-list">
        <div className="history-list-heading">
          <h2>All sessions</h2>
          <span>
            {filteredSessions.length} {filteredSessions.length === 1 ? 'session' : 'sessions'}
          </span>
        </div>

        {isLoading ? (
          <div className="history-empty-state">
            <p>Loading your sessions...</p>
          </div>
        ) : loadError ? (
          <div className="history-empty-state">
            <p>{loadError}</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              Retry
            </button>
          </div>
        ) : filteredSessions.length > 0 ? (
          <div className="history-session-list-items">
            {filteredSessions.map((session) => {
              const hobby = hobbies.find(
                (item) => item.id === session.hobbyId,
              )

              return (
                <article
                  className="history-session-card"
                  key={session.id}
                  onClick={() => setSelectedSession(session)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setSelectedSession(session)
                    }
                  }}
                >
                  <div className="history-session-main">
                    <div
                      className="history-session-color"
                      style={{
                        backgroundColor: hobby?.color ?? 'var(--color-accent)',
                      }}
                    />

                    <div className="history-session-info">
                      <div className="history-session-title">
                        <h3>{hobby?.name ?? 'Archived or unknown hobby'}</h3>
                        <span className="history-session-mode">
                          {session.mode === 'pomodoro'
                            ? 'Pomodoro'
                            : 'Stopwatch'}
                        </span>
                      </div>

                      <div className="history-session-meta">
                        <span>
                          <CalendarDays size={14} />
                          {formatSessionDate(session.startedAt)}
                        </span>

                        <span>
                          <Clock size={14} />
                          {formatSessionTime(session.startedAt)}
                          {' – '}
                          {formatSessionTime(session.endedAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <strong className="history-session-duration">
                    {formatDuration(session.durationSeconds)}
                  </strong>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="history-empty-state">
            <div className="history-empty-icon">
              <HistoryIcon size={26} />
            </div>

            {sessions.length === 0 ? (
              <>
                <h2>No sessions yet</h2>
                <p>
                  Completed hobby sessions will appear here.
                  Start tracking your time to build your history.
                </p>
              </>
            ) : (
              <>
                <h2>No matching sessions</h2>
                <p>
                  No sessions match your current filters.
                  Try changing your filters or clearing them.
                </p>

                <button
                  type="button"
                  className="history-clear-button"
                  onClick={() => {
                    setSelectedHobbyId('')
                    setStartDate('')
                    setEndDate('')
                  }}
                >
                  Clear filters
                </button>
              </>
            )}
          </div>
        )}
      </section>


      {showCreateForm && (
        <div
          className="history-modal-overlay"
          onClick={() => {
            if (!isCreating) {
              setShowCreateForm(false)
              setActionError('')
            }
          }}
        >
          <section
            className="history-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-create-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="history-details-header">
              <div>
                <h2 id="history-create-title">Log a session</h2>
                <p>Manually record time spent on a hobby.</p>
              </div>

              <button
                type="button"
                className="history-details-close"
                onClick={() => {
                  setShowCreateForm(false)
                  setActionError('')
                }}
                disabled={isCreating}
                aria-label="Close form"
              >
                ×
              </button>
            </header>

            <form
              className="history-edit-form"
              onSubmit={(event) => {
                event.preventDefault()
                void handleCreateSession()
              }}
              style={{ padding: 22 }}
            >
              <label>
                Hobby
                <select
                  value={createDraft.hobbyId}
                  onChange={(event) =>
                    setCreateDraft({
                      ...createDraft,
                      hobbyId: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Choose a hobby</option>
                  {hobbies.filter((hobby) => !hobby.archived).map((hobby) => (
                    <option key={hobby.id} value={hobby.id}>
                      {hobby.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Tracking mode
                <select
                  value={createDraft.mode}
                  onChange={(event) =>
                    setCreateDraft({
                      ...createDraft,
                      mode: event.target.value as Session['mode'],
                    })
                  }
                >
                  <option value="stopwatch">Stopwatch</option>
                  <option value="pomodoro">Pomodoro</option>
                </select>
              </label>


              <label>
                Start time
                <input
                  type="text"
                  placeholder="MM/DD/YYYY 2:30 PM"
                  value={createDraft.startedAt}
                  onChange={(event) =>
                    setCreateDraft({
                      ...createDraft,
                      startedAt: event.target.value,
                    })
                  }
                  required
                />
              </label>



              <label>
                End time
                <input
                  type="text"
                  placeholder="MM/DD/YYYY 3:30 PM"
                  value={createDraft.endedAt}
                  onChange={(event) =>
                    setCreateDraft({
                      ...createDraft,
                      endedAt: event.target.value,
                    })
                  }
                  required
                />
              </label>


              <label>
                Notes (optional)
                <textarea
                  value={createDraft.notes}
                  onChange={(event) =>
                    setCreateDraft({
                      ...createDraft,
                      notes: event.target.value,
                    })
                  }
                  rows={3}
                  placeholder="What did you work on?"
                />
              </label>

              {actionError && (
                <p className="history-filter-error">{actionError}</p>
              )}

              <button
                type="submit"
                className="history-edit-save"
                disabled={isCreating}
              >
                {isCreating ? 'Saving...' : 'Save session'}
              </button>
            </form>
          </section>
        </div>
      )}


      {selectedSession && (
        <div
          className="history-modal-overlay"
          onClick={() => setSelectedSession(null)}
        >
          <section
            className="history-details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="history-details-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="history-details-header">
              <div>
                <h2 id="history-details-title">Session details</h2>
                <p>Review your recorded activity.</p>
              </div>

              <button
                type="button"
                className="history-details-close"
                onClick={() => setSelectedSession(null)}
                aria-label="Close session details"
              >
                ×
              </button>
            </header>


            <div className="history-details-content">
              {isEditing && editDraft ? (
                <form
                  className="history-edit-form"
                  onSubmit={(event) => {
                    event.preventDefault()

                    if (!selectedSession) return

                    const startMs = new Date(editDraft.startedAt).getTime()
                    const endMs = new Date(editDraft.endedAt).getTime()

                    if (
                      !editDraft.hobbyId ||
                      !Number.isFinite(startMs) ||
                      !Number.isFinite(endMs) ||
                      endMs < startMs
                    ) {
                      setActionError(
                        'Choose a hobby and valid start and end times.',
                      )
                      return
                    }

                    void handleSaveSession(selectedSession, {
                      hobbyId: editDraft.hobbyId,
                      mode: editDraft.mode,
                      startedAt: new Date(startMs).toISOString(),
                      endedAt: new Date(endMs).toISOString(),
                      durationMs: endMs - startMs,
                      notes: editDraft.notes,
                    })
                  }}
                >
                  <label>
                    Hobby
                    <select
                      value={editDraft.hobbyId}
                      onChange={(event) =>
                        setEditDraft({
                          ...editDraft,
                          hobbyId: event.target.value,
                        })
                      }
                      required
                    >
                      <option value="">Choose a hobby</option>
                      {hobbies.map((hobby) => (
                        <option key={hobby.id} value={hobby.id}>
                          {hobby.name}{hobby.archived ? ' (Archived)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Tracking mode
                    <select
                      value={editDraft.mode}
                      onChange={(event) =>
                        setEditDraft({
                          ...editDraft,
                          mode: event.target.value as Session['mode'],
                        })
                      }
                    >
                      <option value="stopwatch">Stopwatch</option>
                      <option value="pomodoro">Pomodoro</option>
                    </select>
                  </label>

                  <label>
                    Start time
                    <input
                      type="datetime-local"
                      value={editDraft.startedAt}
                      onChange={(event) =>
                        setEditDraft({
                          ...editDraft,
                          startedAt: event.target.value,
                        })
                      }
                      required
                    />
                  </label>

                  <label>
                    End time
                    <input
                      type="datetime-local"
                      value={editDraft.endedAt}
                      min={editDraft.startedAt || undefined}
                      onChange={(event) =>
                        setEditDraft({
                          ...editDraft,
                          endedAt: event.target.value,
                        })
                      }
                      required
                    />
                  </label>

                  <label>
                    Notes
                    <textarea
                      value={editDraft.notes}
                      onChange={(event) =>
                        setEditDraft({
                          ...editDraft,
                          notes: event.target.value,
                        })
                      }
                      rows={3}
                      placeholder="Add notes about this session..."
                    />
                  </label>

                  {actionError && (
                    <p className="history-filter-error">{actionError}</p>
                  )}

                  <button
                    type="submit"
                    className="history-edit-save"
                    disabled={isSaving}
                  >
                    {isSaving ? 'Saving...' : 'Save changes'}
                  </button>
                </form>
              ) : (
                <>
                  <div className="history-details-hobby">
                    <span
                      className="history-session-color"
                      style={{
                        backgroundColor:
                          hobbies.find(
                            (hobby) => hobby.id === selectedSession.hobbyId,
                          )?.color ?? 'var(--color-accent)',
                      }}
                    />

                    <div>
                      <strong>
                        {hobbies.find(
                          (hobby) => hobby.id === selectedSession.hobbyId,
                        )?.name ?? 'Archived or unknown hobby'}
                      </strong>
                      <span>
                        {selectedSession.mode === 'pomodoro'
                          ? 'Pomodoro'
                          : 'Stopwatch'}
                      </span>
                    </div>
                  </div>

                  <div className="history-details-grid">
                    <div>
                      <span>Date</span>
                      <strong>
                        {formatSessionDate(selectedSession.startedAt)}
                      </strong>
                    </div>

                    <div>
                      <span>Duration</span>
                      <strong>
                        {formatDuration(selectedSession.durationSeconds)}
                      </strong>
                    </div>

                    <div>
                      <span>Started</span>
                      <strong>
                        {formatSessionTime(selectedSession.startedAt)}
                      </strong>
                    </div>

                    <div>
                      <span>Ended</span>
                      <strong>
                        {formatSessionTime(selectedSession.endedAt)}
                      </strong>
                    </div>
                  </div>

                  <div className="history-details-notes">
                    <span>Notes</span>
                    <p>
                      {selectedSession.notes?.trim() ||
                        'No notes for this session.'}
                    </p>
                  </div>

                  {actionError && (
                    <p className="history-filter-error">{actionError}</p>
                  )}
                </>
              )}
            </div>



            <footer className="history-details-footer">
              {isEditing ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false)
                    setActionError('')
                  }}
                  disabled={isSaving}
                >
                  Cancel editing
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="history-delete-button"
                    onClick={() => void handleDeleteSession(selectedSession.id)}
                    disabled={deletingSessionId === selectedSession.id}
                  >
                    {deletingSessionId === selectedSession.id ? 'Deleting...' : 'Delete'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartEditing(selectedSession)}
                  >
                    Edit session
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSession(null)}
                  >
                    Close
                  </button>
                </>
              )}
            </footer>

          </section>
        </div>
      )}
    </div>
  )
}

export default HistoryPage
