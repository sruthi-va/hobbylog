
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockLoad, mockExecute } = vi.hoisted(() => ({
  mockLoad: vi.fn(),
  mockExecute: vi.fn(),
}))

vi.mock('@tauri-apps/plugin-sql', () => ({
  default: {
    load: mockLoad,
  },
}))

describe('database', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()

    mockLoad.mockResolvedValue({
      execute: mockExecute,
    })

    mockExecute.mockResolvedValue(undefined)
  })

  it('loads the Hobbylog SQLite database', async () => {
    const { getDatabase } = await import('./database')

    await getDatabase()

    expect(mockLoad).toHaveBeenCalledOnce()
    expect(mockLoad).toHaveBeenCalledWith('sqlite:hobbylog.db')
  })

  it('reuses the same database connection', async () => {
    const { getDatabase } = await import('./database')

    const firstConnection = getDatabase()
    const secondConnection = getDatabase()

    expect(firstConnection).toBe(secondConnection)
    expect(mockLoad).toHaveBeenCalledOnce()
  })

  it('creates all required tables and indexes', async () => {
    const { initializeDatabase } = await import('./database')

    await initializeDatabase()

    expect(mockExecute).toHaveBeenCalledTimes(5)

    const queries = mockExecute.mock.calls.map(
      ([query]) => query as string,
    )

    expect(queries.some((query) => query.includes('CREATE TABLE IF NOT EXISTS hobbies'))).toBe(true)
    expect(queries.some((query) => query.includes('CREATE TABLE IF NOT EXISTS sessions'))).toBe(true)
    expect(queries.some((query) => query.includes('CREATE TABLE IF NOT EXISTS timer_state'))).toBe(true)
    expect(queries.some((query) => query.includes('idx_sessions_hobby_id'))).toBe(true)
    expect(queries.some((query) => query.includes('idx_sessions_started_at'))).toBe(true)
  })

  it('can initialize the database repeatedly', async () => {
    const { initializeDatabase } = await import('./database')

    await initializeDatabase()
    await initializeDatabase()

    expect(mockLoad).toHaveBeenCalledOnce()
    expect(mockExecute).toHaveBeenCalledTimes(10)

    for (const [query] of mockExecute.mock.calls) {
      expect(query).toContain('IF NOT EXISTS')
    }
  })
})
