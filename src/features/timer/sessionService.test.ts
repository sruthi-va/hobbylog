
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockExecute, mockInitializeDatabase, mockGetDatabase } = vi.hoisted(
  () => ({
    mockExecute: vi.fn(),
    mockInitializeDatabase: vi.fn(),
    mockGetDatabase: vi.fn(),
  }),
)

vi.mock('../../lib/database', () => ({
  initializeDatabase: mockInitializeDatabase,
  getDatabase: mockGetDatabase,
}))

import {
  createSession,
  updateSession,
  deleteSession,
} from './sessionService'

describe('createSession', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockInitializeDatabase.mockResolvedValue(undefined)
    mockGetDatabase.mockResolvedValue({
      execute: mockExecute,
    })
    mockExecute.mockResolvedValue(undefined)

    vi.stubGlobal('crypto', {
      randomUUID: () => 'test-session-id',
    })
  })

  it('creates a session with the correct duration in seconds', async () => {
    const session = await createSession({
      hobbyId: 'hobby-1',
      mode: 'stopwatch',
      startedAt: '2026-12-01T10:00:00.000Z',
      endedAt: '2026-12-01T10:30:00.000Z',
      durationMs: 30 * 60 * 1000,
    })

    expect(session.durationSeconds).toBe(1800)
    expect(session.id).toBe('test-session-id')
    expect(session.hobbyId).toBe('hobby-1')
    expect(session.mode).toBe('stopwatch')
  })

  it('floors partial seconds instead of rounding them', async () => {
    const session = await createSession({
      hobbyId: 'hobby-1',
      mode: 'pomodoro',
      startedAt: '2026-12-01T10:00:00.000Z',
      endedAt: '2026-12-01T10:00:01.500Z',
      durationMs: 1500,
    })

    expect(session.durationSeconds).toBe(1)
  })

  it('supports sessions lasting multiple hours', async () => {
    const session = await createSession({
      hobbyId: 'hobby-1',
      mode: 'stopwatch',
      startedAt: '2026-12-01T08:00:00.000Z',
      endedAt: '2026-12-01T11:30:00.000Z',
      durationMs: 3.5 * 60 * 60 * 1000,
    })

    expect(session.durationSeconds).toBe(12600)
  })

  it('allows zero-duration sessions', async () => {
    const session = await createSession({
      hobbyId: 'hobby-1',
      mode: 'stopwatch',
      startedAt: '2026-12-01T10:00:00.000Z',
      endedAt: '2026-12-01T10:00:00.000Z',
      durationMs: 0,
    })

    expect(session.durationSeconds).toBe(0)
  })

  it('rejects sessions without a hobby', async () => {
    await expect(
      createSession({
        hobbyId: '   ',
        mode: 'stopwatch',
        startedAt: '2026-12-01T10:00:00.000Z',
        endedAt: '2026-12-01T10:30:00.000Z',
        durationMs: 1800000,
      }),
    ).rejects.toThrow('A hobby must be selected')

    expect(mockExecute).not.toHaveBeenCalled()
  })

  it('rejects negative durations', async () => {
    await expect(
      createSession({
        hobbyId: 'hobby-1',
        mode: 'stopwatch',
        startedAt: '2026-12-01T10:00:00.000Z',
        endedAt: '2026-12-01T10:30:00.000Z',
        durationMs: -1000,
      }),
    ).rejects.toThrow('valid non-negative number')
  })

  it('rejects invalid timestamps', async () => {
    await expect(
      createSession({
        hobbyId: 'hobby-1',
        mode: 'stopwatch',
        startedAt: 'not-a-date',
        endedAt: '2026-12-01T10:30:00.000Z',
        durationMs: 1000,
      }),
    ).rejects.toThrow('valid dates')
  })

  it('rejects end times earlier than start times', async () => {
    await expect(
      createSession({
        hobbyId: 'hobby-1',
        mode: 'stopwatch',
        startedAt: '2026-12-01T11:00:00.000Z',
        endedAt: '2026-12-01T10:00:00.000Z',
        durationMs: 1000,
      }),
    ).rejects.toThrow('cannot be before')
  })

  it('trims session notes', async () => {
    const session = await createSession({
      hobbyId: 'hobby-1',
      mode: 'pomodoro',
      startedAt: '2026-12-01T10:00:00.000Z',
      endedAt: '2026-12-01T10:30:00.000Z',
      durationMs: 1800000,
      notes: '  Practice coding  ',
    })

    expect(session.notes).toBe('Practice coding')
  })
})


describe('updateSession', () => {
  it('updates a session with the correct values', async () => {
    await updateSession('session-123', {
      hobbyId: 'hobby-2',
      mode: 'pomodoro',
      startedAt: '2026-12-01T10:00:00.000Z',
      endedAt: '2026-12-01T10:30:00.000Z',
      durationMs: 1800000,
      notes: '  Updated notes  ',
    })

    expect(mockExecute).toHaveBeenCalledOnce()

    const [query, params] = mockExecute.mock.calls[0]

    expect(query).toContain('UPDATE sessions')
    expect(params).toEqual([
      'hobby-2',
      'pomodoro',
      '2026-12-01T10:00:00.000Z',
      '2026-12-01T10:30:00.000Z',
      1800,
      'Updated notes',
      'session-123',
    ])
  })

  it('rejects updates with invalid durations', async () => {
    await expect(
      updateSession('session-123', {
        hobbyId: 'hobby-1',
        mode: 'stopwatch',
        startedAt: '2026-12-01T10:00:00.000Z',
        endedAt: '2026-12-01T10:30:00.000Z',
        durationMs: -1000,
      }),
    ).rejects.toThrow('valid non-negative number')

    expect(mockExecute).not.toHaveBeenCalled()
  })

  it('rejects updates with an end time before the start time', async () => {
    await expect(
      updateSession('session-123', {
        hobbyId: 'hobby-1',
        mode: 'stopwatch',
        startedAt: '2026-12-01T11:00:00.000Z',
        endedAt: '2026-12-01T10:00:00.000Z',
        durationMs: 1000,
      }),
    ).rejects.toThrow('cannot be before')

    expect(mockExecute).not.toHaveBeenCalled()
  })
})

describe('deleteSession', () => {
  it('deletes the session with the specified ID', async () => {
    await deleteSession('session-123')

    expect(mockExecute).toHaveBeenCalledOnce()

    const [query, params] = mockExecute.mock.calls[0]

    expect(query).toContain('DELETE FROM sessions')
    expect(params).toEqual(['session-123'])
  })
})
