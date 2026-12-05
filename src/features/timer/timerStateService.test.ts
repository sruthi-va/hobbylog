
import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  mockExecute,
  mockSelect,
  mockInitializeDatabase,
  mockGetDatabase,
} = vi.hoisted(() => ({
  mockExecute: vi.fn(),
  mockSelect: vi.fn(),
  mockInitializeDatabase: vi.fn(),
  mockGetDatabase: vi.fn(),
}))

vi.mock('../../lib/database', () => ({
  initializeDatabase: mockInitializeDatabase,
  getDatabase: mockGetDatabase,
}))

import {
  saveTimerState,
  getSavedTimerState,
  clearSavedTimerState,
  type PersistedTimerState,
} from './timerStateService'

const validState: PersistedTimerState = {
  timer: {
    mode: 'pomodoro',
    status: 'running',
    phase: 'focus',
    durationMs: 1500000,
    remainingMs: 900000,
    accumulatedMs: 600000,
    completedFocusSessions: 2,
    hobbyId: 'hobby-1',
    startedAt: 1000,
    endsAt: 901000,
  },
  settings: {
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    sessionsUntilLongBreak: 4,
  },
  selectedHobbyId: 'hobby-1',
  sessionStartedAt: 1000,
}

describe('timerStateService', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    mockInitializeDatabase.mockResolvedValue(undefined)
    mockGetDatabase.mockResolvedValue({
      execute: mockExecute,
      select: mockSelect,
    })
    mockExecute.mockResolvedValue(undefined)
    mockSelect.mockResolvedValue([])
  })

  describe('saveTimerState', () => {
    it('saves the complete timer state to the database', async () => {
      await saveTimerState(validState)

      expect(mockExecute).toHaveBeenCalledOnce()

      const [query, params] = mockExecute.mock.calls[0]

      expect(query).toContain('INSERT INTO timer_state')
      expect(JSON.parse(params[0])).toEqual(validState)
      expect(params[1]).toBeTypeOf('string')
    })

    it('updates the existing saved state when saving again', async () => {
      await saveTimerState(validState)
      await saveTimerState({
        ...validState,
        selectedHobbyId: 'hobby-2',
      })

      expect(mockExecute).toHaveBeenCalledTimes(2)

      const [, params] = mockExecute.mock.calls[1]

      expect(JSON.parse(params[0]).selectedHobbyId).toBe('hobby-2')
    })
  })

  describe('getSavedTimerState', () => {
    it('restores a previously saved timer state', async () => {
      mockSelect.mockResolvedValue([
        { state_json: JSON.stringify(validState), saved_at: '2026-12-05T10:00:00.000Z' },
      ])

      const result = await getSavedTimerState()

      expect(result).toEqual(validState)
    })

    it('returns null when no saved state exists', async () => {
      mockSelect.mockResolvedValue([])

      const result = await getSavedTimerState()

      expect(result).toBeNull()
    })

    it('returns null when saved JSON is corrupted', async () => {
      mockSelect.mockResolvedValue([
        { state_json: '{invalid json', saved_at: '2026-12-05T10:00:00.000Z' },
      ])

      const result = await getSavedTimerState()

      expect(result).toBeNull()
    })

    it('returns null when saved state has an invalid format', async () => {
      mockSelect.mockResolvedValue([
        {
          state_json: JSON.stringify({ timer: {}, settings: {} }),
          saved_at: '2026-12-05T10:00:00.000Z',
        },
      ])

      const result = await getSavedTimerState()

      expect(result).toBeNull()
    })
  })

  describe('clearSavedTimerState', () => {
    it('deletes the saved timer state', async () => {
      await clearSavedTimerState()

      expect(mockExecute).toHaveBeenCalledOnce()

      const [query] = mockExecute.mock.calls[0]

      expect(query).toContain('DELETE FROM timer_state')
    })
  })
})
