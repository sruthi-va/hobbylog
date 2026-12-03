
import { useEffect, useState } from 'react'
import {
  Clock,
  Heart,
  TrendingUp,
  ChevronLeft,
  ChevronRight, 
} from 'lucide-react'
import { getActiveHobbies } from '../hobbies/hobbyService'
import { getSessions } from '../timer/sessionService'
import type { Hobby } from '../../types/hobby'
import type { Session } from '../../types/session'
import Heatmap from '../heatmap/Heatmap'
import './DashboardPage.css'

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  if (hours === 0) return `${minutes}m`
  return `${hours}h ${String(minutes).padStart(2, '0')}m`
}

function getStartOfWeek(date: Date): Date {
  const start = new Date(date)
  const daysSinceMonday = (start.getDay() + 6) % 7

  start.setDate(start.getDate() - daysSinceMonday)
  start.setHours(0, 0, 0, 0)

  return start
}




function getSessionsForDay(
  sessions: Session[],
  dateKey: string,
) {
  const [year, month, day] = dateKey.split('-').map(Number)

  const dayStart = new Date(year, month - 1, day)
  const dayEnd = new Date(dayStart)
  dayEnd.setDate(dayEnd.getDate() + 1)

  return sessions.flatMap((session) => {
    const sessionStart = new Date(session.startedAt).getTime()
    const sessionEnd = new Date(session.endedAt).getTime()

    if (
      !Number.isFinite(sessionStart) ||
      !Number.isFinite(sessionEnd) ||
      sessionEnd <= sessionStart
    ) {
      return []
    }

    const overlapStart = Math.max(
      sessionStart,
      dayStart.getTime(),
    )
    const overlapEnd = Math.min(
      sessionEnd,
      dayEnd.getTime(),
    )

    if (overlapEnd <= overlapStart) return []

    return [{
      ...session,
      dailyDurationSeconds: Math.floor(
        (overlapEnd - overlapStart) / 1000,
      ),
      dailyStart: new Date(overlapStart).toLocaleTimeString(
        undefined,
        { hour: 'numeric', minute: '2-digit' },
      ),
      dailyEnd: new Date(overlapEnd).toLocaleTimeString(
        undefined,
        { hour: 'numeric', minute: '2-digit' },
      ),
    }]
  })
}


function getTrackedSecondsInRange(
  sessions: Session[],
  rangeStart: Date,
  rangeEnd: Date,
): number {
  return sessions.reduce((total, session) => {
    const sessionStart = new Date(session.startedAt).getTime()
    const sessionEnd = new Date(session.endedAt).getTime()

    if (
      !Number.isFinite(sessionStart) ||
      !Number.isFinite(sessionEnd) ||
      sessionEnd <= sessionStart
    ) {
      return total
    }

    const overlapStart = Math.max(
      sessionStart,
      rangeStart.getTime(),
    )
    const overlapEnd = Math.min(
      sessionEnd,
      rangeEnd.getTime(),
    )

    if (overlapEnd <= overlapStart) return total

    return total + Math.floor(
      (overlapEnd - overlapStart) / 1000,
    )
  }, 0)
}



function DashboardPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [hobbies, setHobbies] = useState<Hobby[]>([])
  const [selectedHobbyId, setSelectedHobbyId] = useState('')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [loadError, setLoadError] = useState('')

  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear(),
  )
  const now = new Date()
  const currentYear = now.getFullYear()

  const weekStart = getStartOfWeek(now)
  const monthStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    1,
  )

  const yearStart = new Date(
    now.getFullYear(),
    0,
    1,
  )

  const weeklySeconds = getTrackedSecondsInRange(
    sessions,
    weekStart,
    now,
  )

  const monthlySeconds = getTrackedSecondsInRange(
    sessions,
    monthStart,
    now,
  )

  const yearlySeconds = getTrackedSecondsInRange(
    sessions,
    yearStart,
    now,
  )


  const hobbyTotals = sessions.reduce((totals, session) => {
    totals.set(
      session.hobbyId,
      (totals.get(session.hobbyId) ?? 0) + session.durationSeconds,
    )

    return totals
  }, new Map<string, number>())

  const mostTrackedHobbyId = [...hobbyTotals.entries()]
    .sort((a, b) => b[1] - a[1])[0]?.[0]

  const mostTrackedHobby = hobbies.find(
    (hobby) => hobby.id === mostTrackedHobbyId,
  )


  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  )

  const elapsedDays = Math.round(
    (
      Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
      ) -
      Date.UTC(
        weekStart.getFullYear(),
        weekStart.getMonth(),
        weekStart.getDate(),
      )
    ) / 86_400_000,
  ) + 1

  const dailyAverageSeconds = Math.floor(
    weeklySeconds / elapsedDays,
  )


  const selectedDaySessions = selectedDate
    ? getSessionsForDay(sessions, selectedDate)
    : []

  const selectedDayTotalSeconds = selectedDaySessions.reduce(
    (total, session) => total + session.dailyDurationSeconds,
    0,
  )


  const summaryCards = [
    {
      label: 'Time this week',
      value: formatDuration(weeklySeconds),
      icon: Clock,
    },
    {
      label: 'Time this month',
      value: formatDuration(monthlySeconds),
      icon: Clock,
    },
    {
      label: 'Time this year',
      value: formatDuration(yearlySeconds),
      icon: TrendingUp,
    },
    {
      label: 'Active hobbies',
      value: String(hobbies.length),
      icon: Heart,
    },
    {
      label: 'Daily average',
      value: formatDuration(dailyAverageSeconds),
      icon: TrendingUp,
    },
    {
      label: 'Most-tracked hobby',
      value: mostTrackedHobby?.name ?? 'None yet',
      icon: Heart,
    },
  ]

  useEffect(() => {
    let cancelled = false

    async function loadDashboardData() {
      try {
        const [loadedSessions, loadedHobbies] = await Promise.all([
          getSessions(),
          getActiveHobbies(),
        ])

        if (!cancelled) {
          setSessions(loadedSessions)
          setHobbies(loadedHobbies)
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error)

        if (!cancelled) {
          setLoadError('Unable to load your activity data.')
        }
      }
    }

    void loadDashboardData()

    return () => {
      cancelled = true
    }
  }, [])

  function handleDayClick(date: string) {
    setSelectedDate(date)
  }

  return (
    <div className="dashboard-page">
      <header className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Your personal hobby overview.</p>
        </div>
      </header>

      <section className="dashboard-summary">
        {summaryCards.map((card) => {
          const Icon = card.icon

          return (
            <div className="summary-card" key={card.label}>
              <div className="summary-card-top">
                <span>{card.label}</span>
                <Icon size={19} />
              </div>

              <strong>{card.value}</strong>
            </div>
          )
        })}
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <h2>Activity overview</h2>

          <div className="heatmap-year-navigation">
            <button
              type="button"
              onClick={() => {
                setSelectedYear((year) => year - 1)
                setSelectedDate(null)
              }}
              aria-label="Previous year"
            >
              <ChevronLeft size={18} />
            </button>

            <span>{selectedYear}</span>

            <button
              type="button"
              onClick={() => {
                setSelectedYear((year) =>
                  Math.min(year + 1, currentYear),
                )
                setSelectedDate(null)
              }}
              disabled={selectedYear >= currentYear}
              aria-label="Next year"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="dashboard-panel">
          {loadError ? (
            <p>{loadError}</p>
          ) : (
            <div style={{ width: '100%' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  marginBottom: '20px',
                }}
              >
                <select
                  value={selectedHobbyId}
                  onChange={(event) => {
                    setSelectedHobbyId(event.target.value)
                    setSelectedDate(null)
                  }}
                  aria-label="Filter heatmap by hobby"
                  className="hobby-select-button"
                >
                  <option value="">All hobbies</option>

                  {hobbies.map((hobby) => (
                    <option key={hobby.id} value={hobby.id}>
                      {hobby.name}
                    </option>
                  ))}
                </select>
              </div>

              <Heatmap
                sessions={sessions}
                year={selectedYear}
                hobbyId={selectedHobbyId || undefined}
                onDayClick={handleDayClick}
              />


              {selectedDate && (
                <div
                  className="selected-day-details"
                  style={{
                    marginTop: '24px',
                    padding: '18px',
                    border: '1px solid var(--color-border)',
                    borderRadius: '10px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '8px',
                      marginBottom: '16px',
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0 }}>
                        {new Date(
                          `${selectedDate}T00:00:00`,
                        ).toLocaleDateString(undefined, {
                          weekday: 'long',
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </h3>

                      <p
                        style={{
                          margin: '5px 0 0',
                          color: 'var(--color-text-muted)',
                          fontSize: '13px',
                        }}
                      >
                        {formatDuration(selectedDayTotalSeconds)} tracked
                      </p>
                    </div>
                  </div>

                  {selectedDaySessions.length > 0 ? (
                    <div style={{ display: 'grid', gap: '12px' }}>
                      {selectedDaySessions.map((session) => {
                        const hobby = hobbies.find(
                          (item) => item.id === session.hobbyId,
                        )

                        return (
                          <div
                            key={session.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '12px',
                              padding: '12px',
                              borderRadius: '8px',
                              background: 'var(--color-background)',
                            }}
                          >
                            <div>
                              <strong>
                                {hobby?.name ?? 'Unknown hobby'}
                              </strong>

                              <p
                                style={{
                                  margin: '4px 0 0',
                                  color: 'var(--color-text-muted)',
                                  fontSize: '12px',
                                }}
                              >
                                {session.dailyStart} – {session.dailyEnd}
                                {' · '}
                                {session.mode === 'pomodoro'
                                  ? 'Pomodoro'
                                  : 'Stopwatch'}
                              </p>
                            </div>

                            <strong style={{ whiteSpace: 'nowrap' }}>
                              {formatDuration(session.dailyDurationSeconds)}
                            </strong>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p
                      style={{
                        color: 'var(--color-text-muted)',
                        fontSize: '13px',
                      }}
                    >
                      No activity tracked on this day.
                    </p>
                  )}
                </div>
              )}

            </div>
          )}
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <h2>Your hobbies</h2>
          <span>{hobbies.length} hobbies</span>
        </div>

        <div className="dashboard-panel">
          {hobbies.length > 0 ? (
            <p>
              You currently have {hobbies.length} active hobbies.
            </p>
          ) : (
            <p>Your tracked hobbies will appear here.</p>
          )}
        </div>
      </section>
    </div>
  )
}

export default DashboardPage
