
import {
  LayoutDashboard,
  Timer,
  Heart,
  History,
  Settings,
} from 'lucide-react'
import './Sidebar.css'

export type Page =
  | 'Dashboard'
  | 'Timer'
  | 'Hobbies'
  | 'History'
  | 'Settings'

interface SidebarProps {
  activePage: Page
  onNavigate: (page: Page) => void
}

const navigationItems = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Timer', icon: Timer },
  { name: 'Hobbies', icon: Heart },
  { name: 'History', icon: History },
] as const

function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Timer size={22} />
        </div>
        <span>Hobbylog</span>
      </div>

      <div className="sidebar-section-label">
        WORKSPACE
      </div>

      <nav className="sidebar-navigation">
        {navigationItems.map((item) => {
          const Icon = item.icon
          const isActive = activePage === item.name

          return (
            <button
              key={item.name}
              className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => onNavigate(item.name)}
            >
              <Icon size={19} strokeWidth={1.8} />
              <span>{item.name}</span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar-bottom">
        <button
          className={`sidebar-nav-item ${activePage === 'Settings' ? 'active' : ''}`}
          onClick={() => onNavigate('Settings')}
        >
          <Settings size={19} strokeWidth={1.8} />
          <span>Settings</span>
        </button>

        <div className="sidebar-footer">
          <span>Hobbylog</span>
          <span>Personal time tracker</span>
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
