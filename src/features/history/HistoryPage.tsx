
import {
  History,
  ChevronDown,
} from 'lucide-react'
import './HistoryPage.css'

function HistoryPage() {
  return (
    <div className="history-page">
      <header className="history-header">
        <div>
          <h1>History</h1>
          <p>Review the time you've spent on your hobbies.</p>
        </div>
      </header>

      <section className="history-summary">
        <div className="history-stat-card">
          <span>Total tracked</span>
          <strong>0h 00m</strong>
        </div>

        <div className="history-stat-card">
          <span>Sessions</span>
          <strong>0</strong>
        </div>
      </section>

      <section className="history-toolbar">
        <button className="history-filter-button" disabled>
          <span>All hobbies</span>
          <ChevronDown size={16} />
        </button>

        <button className="history-filter-button" disabled>
          <span>All time</span>
          <ChevronDown size={16} />
        </button>
      </section>

      <section className="history-empty-state">
        <div className="history-empty-icon">
          <History size={26} />
        </div>

        <h2>No sessions yet</h2>

        <p>
          Completed hobby sessions will appear here.
          Start tracking your time to build your history.
        </p>
      </section>
    </div>
  )
}

export default HistoryPage
