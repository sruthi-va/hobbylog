
export type SessionMode = 'pomodoro' | 'stopwatch'

export interface Session {
  id: string
  hobbyId: string
  mode: SessionMode
  startedAt: string
  endedAt: string
  durationSeconds: number
  notes: string
}

export interface CreateSessionInput {
  hobbyId: string
  mode: SessionMode
  startedAt: string
  endedAt: string
  durationMs: number
  notes?: string
}
