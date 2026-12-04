
import { getDatabase, initializeDatabase } from '../../lib/database'
import type {
  Session,
  CreateSessionInput,
} from '../../types/session'

interface SessionRow {
  id: string
  hobby_id: string
  mode: Session['mode']
  started_at: string
  ended_at: string
  duration_seconds: number
  notes: string
}

export interface UpdateSessionInput {
  hobbyId: string
  mode: Session['mode']
  startedAt: string
  endedAt: string
  durationMs: number
  notes?: string
}

function mapSessionRow(row: SessionRow): Session {
  return {
    id: row.id,
    hobbyId: row.hobby_id,
    mode: row.mode,
    startedAt: row.started_at,
    endedAt: row.ended_at,
    durationSeconds: row.duration_seconds,
    notes: row.notes,
  }
}

function validateSessionInput(input: {
  hobbyId: string
  startedAt: string
  endedAt: string
  durationMs: number
}): void {
  if (!input.hobbyId.trim()) {
    throw new Error('A hobby must be selected for this session.')
  }

  if (!Number.isFinite(input.durationMs) || input.durationMs < 0) {
    throw new Error('Session duration must be a valid non-negative number.')
  }

  if (
    Number.isNaN(Date.parse(input.startedAt)) ||
    Number.isNaN(Date.parse(input.endedAt))
  ) {
    throw new Error('Session timestamps must be valid dates.')
  }

  if (Date.parse(input.endedAt) < Date.parse(input.startedAt)) {
    throw new Error('Session end time cannot be before its start time.')
  }
}

export async function createSession(
  input: CreateSessionInput,
): Promise<Session> {
  validateSessionInput(input)

  const durationSeconds = Math.floor(input.durationMs / 1000)

  const session: Session = {
    id: crypto.randomUUID(),
    hobbyId: input.hobbyId,
    mode: input.mode,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    durationSeconds,
    notes: input.notes?.trim() ?? '',
  }

  await initializeDatabase()
  const db = await getDatabase()

  await db.execute(
    `INSERT INTO sessions (
      id,
      hobby_id,
      mode,
      started_at,
      ended_at,
      duration_seconds,
      notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      session.id,
      session.hobbyId,
      session.mode,
      session.startedAt,
      session.endedAt,
      session.durationSeconds,
      session.notes,
    ],
  )

  return session
}

export async function getSessions(): Promise<Session[]> {
  await initializeDatabase()
  const db = await getDatabase()

  const rows = await db.select<SessionRow[]>(
    'SELECT * FROM sessions ORDER BY started_at DESC',
  )

  return rows.map(mapSessionRow)
}

export async function getSessionsForHobby(
  hobbyId: string,
): Promise<Session[]> {
  await initializeDatabase()
  const db = await getDatabase()

  const rows = await db.select<SessionRow[]>(
    `SELECT * FROM sessions
     WHERE hobby_id = ?
     ORDER BY started_at DESC`,
    [hobbyId],
  )

  return rows.map(mapSessionRow)
}

export async function updateSession(
  id: string,
  input: UpdateSessionInput,
): Promise<void> {
  validateSessionInput(input)

  await initializeDatabase()
  const db = await getDatabase()

  await db.execute(
    `UPDATE sessions
     SET hobby_id = ?,
         mode = ?,
         started_at = ?,
         ended_at = ?,
         duration_seconds = ?,
         notes = ?
     WHERE id = ?`,
    [
      input.hobbyId,
      input.mode,
      input.startedAt,
      input.endedAt,
      Math.floor(input.durationMs / 1000),
      input.notes?.trim() ?? '',
      id,
    ],
  )
}

export async function deleteSession(id: string): Promise<void> {
  await initializeDatabase()
  const db = await getDatabase()

  await db.execute(
    'DELETE FROM sessions WHERE id = ?',
    [id],
  )
}
