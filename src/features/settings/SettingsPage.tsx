
import { useState } from 'react'
import {
  Clock,
  Sun,
  Moon,
  Monitor,
  Download,
  ChevronRight,
} from 'lucide-react'
import { exportBackup, importBackup } from '../../lib/backupService'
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
  const [isExporting, setIsExporting] = useState(false)
  const [backupMessage, setBackupMessage] = useState('')
  const [backupError, setBackupError] = useState(false)

  async function handleBackup() {
    try {
      setIsExporting(true)
      setBackupMessage('')
      setBackupError(false)

      const exported = await exportBackup()

      if (exported) {
        setBackupMessage('Your backup was exported successfully.')
      } else {
        setBackupMessage('Backup export cancelled.')
      }
    } catch (error) {
      console.error('Failed to export backup:', error)
      setBackupError(true)
      setBackupMessage(
        error instanceof Error
          ? error.message
          : 'Unable to export your backup.',
      )
    } finally {
      setIsExporting(false)
    }
  }

  async function handleRestore() {
    try {
      setIsExporting(true)
      setBackupMessage('')
      setBackupError(false)

      const restored = await importBackup()

      if (restored) {
        setBackupMessage(
          'Backup restored successfully. Please restart Hobbylog to reload your data.',
        )
      } else {
        setBackupMessage('Backup restoration cancelled.')
      }
    } catch (error) {
      console.error('Failed to restore backup:', error)
      setBackupError(true)
      setBackupMessage(
        error instanceof Error
          ? error.message
          : 'Unable to restore your backup.',
      )
    } finally {
      setIsExporting(false)
    }
  }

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
          <button
            type="button"
            className="settings-action"
            onClick={() => void handleBackup()}
            disabled={isExporting}
          >
            <span>
              {isExporting ? 'Exporting backup...' : 'Export full backup'}
            </span>
            <ChevronRight size={18} />
          </button>

          <button
            type="button"
            className="settings-action"
            onClick={() => void handleRestore()}
            disabled={isExporting}
          >
            <span>
              {isExporting ? 'Working...' : 'Restore from backup'}
            </span>
            <ChevronRight size={18} />
          </button>

          <p style={{ padding: '0 18px 14px', fontSize: 13 }}>
            Save all your hobbies, sessions, and timer state to a JSON file.
          </p>

          {backupMessage && (
            <p
              role={backupError ? 'alert' : 'status'}
              style={{
                padding: '0 18px 14px',
                fontSize: 13,
                color: backupError ? 'var(--color-danger)' : 'var(--color-accent)',
              }}
            >
              {backupMessage}
            </p>
          )}
        </div>
      </section>

      <p className="settings-footer">
        Hobbylog · Personal time tracker
      </p>
    </div>
  )
}

export default SettingsPage
