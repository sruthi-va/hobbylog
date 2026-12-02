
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

const summaryCards = [
  {
    label: 'Time this week',
    value: '0h 00m',
    icon: Clock,
  },
  {
    label: 'Active hobbies',
    value: '0',
    icon: Heart,
  },
  {
    label: 'Daily average',
    value: '0m',
    icon: TrendingUp,
  },
]

function DashboardPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [hobbies, setHobbies] = useState<Hobby[]>([])
  const [selectedHobbyId, setSelectedHobbyId] = useState('')
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [loadError, setLoadError] = useState('')

  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear(),
  )
  const currentYear = new Date().getFullYear()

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
                setSelectedYear((year) => Math.min(year + 1, currentYear))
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
                <p
                  style={{
                    marginTop: '16px',
                    textAlign: 'center',
                    color: 'var(--color-text-muted)',
                    fontSize: '13px',
                  }}
                >
                  Selected date:{' '}
                  {new Date(
                    `${selectedDate}T00:00:00`,
                  ).toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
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
