
import {
  Clock,
  Sun,
  Moon,
  Monitor,
  Download,
  ChevronRight,
} from 'lucide-react'
import './SettingsPage.css'

type Theme = 'Dark' | 'Light' | 'System'

interface SettingsPageProps {
  theme: Theme
  onThemeChange: (theme: Theme) => void
}

function SettingsPage({
  theme,
  onThemeChange,
}: SettingsPageProps) {
  return (
    <div className="settings-page">
      <header className="settings-header">
        <h1>Settings</h1>
        <p>Customize your Hobbylog experience.</p>
      </header>

      <section className="settings-section">
        <div className="settings-section-heading">
          <Clock size={19} />
          <h2>Timer preferences</h2>
        </div>

        <div className="settings-panel">
          <div className="settings-row">
            <span>Focus duration</span>
            <span className="settings-value">25 minutes</span>
          </div>

          <div className="settings-row">
            <span>Short break</span>
            <span className="settings-value">5 minutes</span>
          </div>

          <div className="settings-row">
            <span>Long break</span>
            <span className="settings-value">15 minutes</span>
          </div>

          <div className="settings-row">
            <span>Sessions until long break</span>
            <span className="settings-value">4</span>
          </div>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <Sun size={19} />
          <h2>Appearance</h2>
        </div>

        <div className="settings-panel">
          <div className="settings-row settings-theme-row">
            <span>Theme</span>

            <div className="theme-options">
              <button
                className={`theme-option ${theme === 'Light' ? 'selected' : ''}`}
                onClick={() => onThemeChange('Light')}
              >
                <Sun size={17} />
                <span>Light</span>
              </button>

              <button
                className={`theme-option ${theme === 'Dark' ? 'selected' : ''}`}
                onClick={() => onThemeChange('Dark')}
              >
                <Moon size={17} />
                <span>Dark</span>
              </button>

              <button
                className={`theme-option ${theme === 'System' ? 'selected' : ''}`}
                onClick={() => onThemeChange('System')}
              >
                <Monitor size={17} />
                <span>System</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <Download size={19} />
          <h2>Data</h2>
        </div>

        <div className="settings-panel">
          <button className="settings-action" disabled>
            <span>Export session data</span>
            <ChevronRight size={18} />
          </button>
        </div>
      </section>

      <p className="settings-footer">
        Hobbylog · Personal time tracker
      </p>
    </div>
  )
}

export default SettingsPage
