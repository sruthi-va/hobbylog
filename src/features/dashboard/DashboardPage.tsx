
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
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'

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


function getMostActiveDays(sessions: Session[]) {
  const dailyTotals = new Map<string, number>()

  sessions.forEach((session) => {
    const sessionStart = new Date(session.startedAt).getTime()
    const sessionEnd = new Date(session.endedAt).getTime()

    if (
      !Number.isFinite(sessionStart) ||
      !Number.isFinite(sessionEnd) ||
      sessionEnd <= sessionStart
    ) {
      return
    }

    const dayStart = new Date(sessionStart)
    dayStart.setHours(0, 0, 0, 0)

    while (dayStart.getTime() < sessionEnd) {
      const dayEnd = new Date(dayStart)
      dayEnd.setDate(dayEnd.getDate() + 1)

      const overlapStart = Math.max(
        sessionStart,
        dayStart.getTime(),
      )
      const overlapEnd = Math.min(
        sessionEnd,
        dayEnd.getTime(),
      )

      if (overlapEnd > overlapStart) {
        const dateKey = [
          dayStart.getFullYear(),
          String(dayStart.getMonth() + 1).padStart(2, '0'),
          String(dayStart.getDate()).padStart(2, '0'),
        ].join('-')

        const seconds = Math.floor(
          (overlapEnd - overlapStart) / 1000,
        )

        dailyTotals.set(
          dateKey,
          (dailyTotals.get(dateKey) ?? 0) + seconds,
        )
      }

      dayStart.setDate(dayStart.getDate() + 1)
    }
  })

  return [...dailyTotals.entries()]
    .map(([date, totalSeconds]) => ({
      date,
      totalSeconds,
    }))
    .sort((a, b) => b.totalSeconds - a.totalSeconds)
    .slice(0, 5)
}


function filterSessionsByDateRange(
  sessions: Session[],
  startDate: string,
  endDate: string,
): Session[] {
  const rangeStart = startDate
    ? new Date(`${startDate}T00:00:00`).getTime()
    : Number.NEGATIVE_INFINITY

  const rangeEnd = endDate
    ? new Date(`${endDate}T00:00:00`).getTime() + 86_400_000
    : Number.POSITIVE_INFINITY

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

    const overlapStart = Math.max(sessionStart, rangeStart)
    const overlapEnd = Math.min(sessionEnd, rangeEnd)

    if (overlapEnd <= overlapStart) return []

    return [{
      ...session,
      startedAt: new Date(overlapStart).toISOString(),
      endedAt: new Date(overlapEnd).toISOString(),
      durationSeconds: Math.floor(
        (overlapEnd - overlapStart) / 1000,
      ),
    }]
  })
}



function DashboardPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [hobbies, setHobbies] = useState<Hobby[]>([])
  const [selectedHobbyId, setSelectedHobbyId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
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

  const invalidDateRange = Boolean(
    startDate && endDate && startDate > endDate,
  )

  const filteredSessions = invalidDateRange
    ? []
    : filterSessionsByDateRange(sessions, startDate, endDate)


  const hobbyTotals = filteredSessions.reduce((totals, session) => {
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

  const recentSessions = [...filteredSessions]
    .sort(
      (a, b) =>
        new Date(b.startedAt).getTime() -
        new Date(a.startedAt).getTime(),
    )
    .slice(0, 5)


  const hobbyBreakdown = hobbies
    .map((hobby) => ({
      ...hobby,
      totalSeconds: hobbyTotals.get(hobby.id) ?? 0,
    }))
    .sort((a, b) => b.totalSeconds - a.totalSeconds)


  const mostActiveDays = getMostActiveDays(filteredSessions)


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
          <h2>Filter activity</h2>
          <button
            type="button"
            onClick={() => {
              setStartDate('')
              setEndDate('')
            }}
            disabled={!startDate && !endDate}
          >
            Clear dates
          </button>
        </div>

        <div
          className="dashboard-panel"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '20px',
            alignItems: 'end',
          }}
        >
          <div style={{ display: 'grid', gap: '8px' }}>
            <label htmlFor="analytics-start-date">
              Start date
            </label>
            <input
              id="analytics-start-date"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gap: '8px' }}>
            <label htmlFor="analytics-end-date">
              End date
            </label>
            <input
              id="analytics-end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
            />
          </div>

          <span style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>
            {startDate || endDate
              ? `${filteredSessions.length} sessions in selected range`
              : 'Showing all tracked activity'}
          </span>

          {invalidDateRange && (
            <p style={{ color: 'var(--color-danger)' }}>
              End date must be on or after the start date.
            </p>
          )}
        </div>
      </section>


      <section className="dashboard-section">
        <div className="section-heading">
          <h2>Recent sessions</h2>
          <span>Last {recentSessions.length} sessions</span>
        </div>

        <div className="dashboard-panel">
          {recentSessions.length > 0 ? (
            <div style={{ display: 'grid', gap: '14px' }}>
              {recentSessions.map((session) => {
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
                      flexWrap: 'wrap',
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
                        {new Date(session.startedAt).toLocaleDateString(
                          undefined,
                          {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          },
                        )}
                        {' · '}
                        {session.mode === 'pomodoro'
                          ? 'Pomodoro'
                          : 'Stopwatch'}
                      </p>
                    </div>

                    <strong>
                      {formatDuration(session.durationSeconds)}
                    </strong>
                  </div>
                )
              })}
            </div>
          ) : (
            <p>No sessions tracked yet. Start your first session!</p>
          )}
        </div>
      </section>




      <section className="dashboard-section">
        <div className="section-heading">
          <h2>Hobby comparison</h2>
          <span>{hobbies.length} active hobbies</span>
        </div>

        <div className="dashboard-panel">
          {hobbyBreakdown.length > 0 ? (
            <ResponsiveContainer
              width="100%"
              height={Math.max(260, hobbyBreakdown.length * 65)}
            >
              <BarChart
                data={hobbyBreakdown}
                layout="vertical"
                margin={{ top: 5, right: 25, bottom: 5, left: 10 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="var(--color-border)"
                />

                <XAxis
                  type="number"
                  tickFormatter={formatDuration}
                  stroke="var(--color-text-muted)"
                  fontSize={12}
                />

                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  stroke="var(--color-text-muted)"
                  fontSize={12}
                />

                <Tooltip
                  formatter={(value) => [
                    formatDuration(Number(value)),
                    'Tracked',
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--color-panel)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '8px',
                    color: 'var(--color-text)',
                  }}
                  labelStyle={{
                    color: 'var(--color-text)',
                  }}
                />

                <Bar
                  dataKey="totalSeconds"
                  name="Tracked time"
                  radius={[0, 6, 6, 0]}
                  barSize={28}
                >
                  {hobbyBreakdown.map((hobby) => (
                    <Cell
                      key={hobby.id}
                      fill={hobby.color}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p>No hobbies available yet.</p>
          )}
        </div>
      </section>


      <section className="dashboard-section">
        <div className="section-heading">
          <h2>Most active days</h2>
          <span>Top 5 days</span>
        </div>

        <div className="dashboard-panel">
          {mostActiveDays.length > 0 ? (
            <div style={{ display: 'grid', gap: '16px' }}>
              {mostActiveDays.map((day, index) => (
                <div
                  key={day.date}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                    }}
                  >
                    <span
                      style={{
                        color: 'var(--color-text-muted)',
                        fontSize: '13px',
                        minWidth: '20px',
                      }}
                    >
                      #{index + 1}
                    </span>

                    <strong>
                      {new Date(
                        `${day.date}T00:00:00`,
                      ).toLocaleDateString(undefined, {
                        weekday: 'long',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </strong>
                  </div>

                  <strong style={{ whiteSpace: 'nowrap' }}>
                    {formatDuration(day.totalSeconds)}
                  </strong>
                </div>
              ))}
            </div>
          ) : (
            <p>No activity tracked yet.</p>
          )}
        </div>
      </section>



    </div>
  )
}

export default DashboardPage
