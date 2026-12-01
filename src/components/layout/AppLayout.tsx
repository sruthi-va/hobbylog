
import type { ReactNode } from 'react'
import Sidebar, { type Page } from './Sidebar'
import './AppLayout.css'

interface AppLayoutProps {
  activePage: Page
  onNavigate: (page: Page) => void
  children: ReactNode
}

function AppLayout({
  activePage,
  onNavigate,
  children,
}: AppLayoutProps) {
  return (
    <div className="app-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={onNavigate}
      />

      <main className="main-content">
        {children}
      </main>
    </div>
  )
}

export default AppLayout
