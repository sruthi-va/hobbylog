
import {
  Clock,
  Heart,
  TrendingUp,
} from 'lucide-react'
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
          <span>This year</span>
        </div>

        <div className="dashboard-panel">
          <p>Your activity heatmap will appear here.</p>
        </div>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <h2>Your hobbies</h2>
          <span>0 hobbies</span>
        </div>

        <div className="dashboard-panel">
          <p>Your tracked hobbies will appear here.</p>
        </div>
      </section>
    </div>
  )
}

export default DashboardPage
