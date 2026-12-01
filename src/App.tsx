
import { useEffect, useState } from 'react'
import AppLayout from './components/layout/AppLayout'
import type { Page } from './components/layout/Sidebar'
import DashboardPage from './features/dashboard/DashboardPage'
import TimerPage from './features/timer/TimerPage'
import HobbiesPage from './features/hobbies/HobbiesPage'
import HistoryPage from './features/history/HistoryPage'
import SettingsPage from './features/settings/SettingsPage'
import './App.css'
import { initializeDatabase } from './lib/database'

function App() {
  const [activePage, setActivePage] = useState<Page>('Dashboard')

  const [theme, setTheme] = useState<'Dark' | 'Light' | 'System'>('Dark')

  useEffect(() => {
    const root = document.documentElement

    if (theme === 'System') {
      root.removeAttribute('data-theme')
    } else {
      root.setAttribute('data-theme', theme.toLowerCase())
    }
  }, [theme])

  useEffect(() => {
    initializeDatabase().catch((error) => {
      console.error('Failed to initialize database:', error)
    })
  }, [])

  return (
    <AppLayout
      activePage={activePage}
      onNavigate={setActivePage}
    >
      {activePage === 'Dashboard' ? (
        <DashboardPage />
      ) : activePage === 'Timer' ? (
        <TimerPage />
      ) : activePage === 'Hobbies' ? (
        <HobbiesPage />
      ) : activePage === 'History' ? (
        <HistoryPage />
      ) : activePage === 'Settings' ? (
        <SettingsPage
          theme={theme}
          onThemeChange={setTheme}
        />
      ) : null}
    </AppLayout>
  )
}

export default App
