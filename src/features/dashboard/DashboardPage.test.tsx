
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'

const { mockGetSessions, mockGetActiveHobbies } = vi.hoisted(() => ({
  mockGetSessions: vi.fn(),
  mockGetActiveHobbies: vi.fn(),
}))

vi.mock('../timer/sessionService', () => ({
  getSessions: mockGetSessions,
}))

vi.mock('../hobbies/hobbyService', () => ({
  getActiveHobbies: mockGetActiveHobbies,
}))

vi.mock('../heatmap/Heatmap', () => ({
  default: () => <div data-testid="heatmap">Activity heatmap</div>,
}))

vi.mock('recharts', () => ({
  BarChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Bar: () => <div />,
  XAxis: () => <div />,
  YAxis: () => <div />,
  CartesianGrid: () => <div />,
  Tooltip: () => <div />,
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Cell: () => <div />,
}))

import DashboardPage from './DashboardPage'

describe('DashboardPage empty states', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSessions.mockResolvedValue([])
    mockGetActiveHobbies.mockResolvedValue([])
  })

  it('renders the dashboard with no sessions or hobbies', async () => {
    render(<DashboardPage />)

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByText('No sessions tracked yet. Start your first session!')).toBeInTheDocument()
    })

    expect(screen.getByText('No hobbies available yet.')).toBeInTheDocument()
    expect(screen.getByText('No activity tracked yet.')).toBeInTheDocument()
    expect(screen.getByText('None yet')).toBeInTheDocument()
    expect(screen.getByText('Activity heatmap')).toBeInTheDocument()
  })

  it('shows an error when dashboard data cannot load', async () => {
    mockGetSessions.mockRejectedValue(new Error('Database unavailable'))

    render(<DashboardPage />)

    await waitFor(() => {
      expect(screen.getByText('Unable to load your activity data.')).toBeInTheDocument()
    })
  })

  it('shows active hobby count when hobbies exist but no sessions do', async () => {
    mockGetActiveHobbies.mockResolvedValue([
      {
        id: 'hobby-1',
        name: 'Reading',
        description: '',
        color: '#ffffff',
        icon: 'book',
        createdAt: '2026-12-01T10:00:00.000Z',
        archived: false,
      },
    ])

    render(<DashboardPage />)

    await waitFor(() => {
      expect(screen.getByText('Reading')).toBeInTheDocument()
    })

    expect(screen.getByText('1', { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getByText('No sessions tracked yet. Start your first session!')).toBeInTheDocument()
    expect(screen.getByText('No activity tracked yet.')).toBeInTheDocument()
  })
})
