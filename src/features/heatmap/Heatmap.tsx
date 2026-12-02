
import type { CSSProperties } from 'react'
import type { Session } from '../../types/session'
import {
  aggregateDailyActivity,
  buildDailyActivity,
  generateYearDates,
} from './heatmapUtils'
import './Heatmap.css'

interface HeatmapProps {
  sessions: Session[]
  year: number
  hobbyId?: string
  onDayClick?: (date: string) => void
}

const WEEKDAY_LABELS = [
  'Sun',
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
]

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0 minutes'

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)

  if (hours === 0) return `${minutes} minutes`
  if (minutes === 0) return `${hours} hours`

  return `${hours}h ${minutes}m`
}

function formatDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)

  return new Date(year, month - 1, day).toLocaleDateString(
    undefined,
    {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    },
  )
}

function Heatmap({
  sessions,
  year,
  hobbyId,
  onDayClick,
}: HeatmapProps) {
  const dates = generateYearDates(year)

  const totals = aggregateDailyActivity(
    sessions,
    year,
    hobbyId,
  )

  const dailyActivity = buildDailyActivity(dates, totals)

  const firstWeekday = dates[0]?.weekday ?? 0

  const weekCount = Math.ceil(
    (firstWeekday + dates.length) / 7,
  )

  const monthPositions = new Map<number, string>()

  dailyActivity.forEach((activity, index) => {
    const [, month, day] = activity.date.split('-').map(Number)

    if (day === 1) {
      const weekIndex = Math.floor(
        (firstWeekday + index) / 7,
      )

      monthPositions.set(weekIndex, MONTH_LABELS[month - 1])
    }
  })

  const monthStyle = (weekIndex: number): CSSProperties => ({
    gridColumn: weekIndex + 1,
  })

  const totalSeconds = dailyActivity.reduce(
    (total, activity) => total + activity.durationSeconds,
    0,
  )

  return (
    <div className="heatmap">
      <div className="heatmap-scroll">
        <div className="heatmap-calendar">
          <div className="heatmap-month-spacer" />

          <div
            className="heatmap-month-labels"
            style={{
              gridTemplateColumns: `repeat(${weekCount}, 12px)`,
            }}
          >
            {Array.from(monthPositions.entries()).map(
              ([weekIndex, month]) => (
                <span
                  key={month}
                  style={monthStyle(weekIndex)}
                >
                  {month}
                </span>
              ),
            )}
          </div>

          <div className="heatmap-weekday-labels">
            {WEEKDAY_LABELS.map((weekday, index) => (
              <span key={weekday}>
                {index % 2 === 1 ? weekday : ''}
              </span>
            ))}
          </div>

          <div
            className="heatmap-grid"
            style={{
              gridTemplateColumns: `repeat(${weekCount}, 12px)`,
              gridTemplateRows: 'repeat(7, 12px)',
            }}
          >
            {dailyActivity.map((activity, index) => {
              const weekIndex = Math.floor(
                (firstWeekday + index) / 7,
              )

              const weekday = dates[index].weekday

              const tooltip = `${formatDate(activity.date)}: ${formatDuration(activity.durationSeconds)} tracked`

              return (
                <button
                  key={activity.date}
                  type="button"
                  className={`heatmap-cell intensity-${activity.intensity}`}
                  style={{
                    gridColumn: weekIndex + 1,
                    gridRow: weekday + 1,
                  }}
                  title={tooltip}
                  aria-label={tooltip}
                  onClick={() => onDayClick?.(activity.date)}
                />
              )
            })}
          </div>
        </div>
      </div>

      <div className="heatmap-footer">
        <span>
          {formatDuration(totalSeconds)} tracked in {year}
        </span>

        <div className="heatmap-legend">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((intensity) => (
            <span
              key={intensity}
              className={`heatmap-cell intensity-${intensity}`}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  )
}

export default Heatmap
