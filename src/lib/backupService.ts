
import { open, save } from '@tauri-apps/plugin-dialog'
import {
  readTextFile,
  writeTextFile,
} from '@tauri-apps/plugin-fs'
import { getDatabase, initializeDatabase } from './database'

interface HobbyRow {
  id: string
  name: string
  description: string
  color: string
  icon: string
  created_at: string
  archived: number
}

interface SessionRow {
  id: string
  hobby_id: string
  mode: string
  started_at: string
  ended_at: string
  duration_seconds: number
  notes: string
}

interface TimerStateRow {
  id: number
  state_json: string
  saved_at: string
}

interface HobbylogBackup {
  app: 'Hobbylog'
  version: 1
  exportedAt: string
  data: {
    hobbies: HobbyRow[]
    sessions: SessionRow[]
    timerState: TimerStateRow[]
  }
}

export async function exportBackup(): Promise<boolean> {
  await initializeDatabase()

  const db = await getDatabase()

  const [hobbies, sessions, timerState] = await Promise.all([
    db.select<HobbyRow[]>('SELECT * FROM hobbies ORDER BY created_at ASC'),
    db.select<SessionRow[]>('SELECT * FROM sessions ORDER BY started_at ASC'),
    db.select<TimerStateRow[]>('SELECT * FROM timer_state'),
  ])

  const backup: HobbylogBackup = {
    app: 'Hobbylog',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      hobbies,
      sessions,
      timerState,
    },
  }

  const filePath = await save({
    title: 'Export Hobbylog Backup',
    defaultPath: `hobbylog-backup-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [
      {
        name: 'Hobbylog Backup',
        extensions: ['json'],
      },
    ],
  })

  if (!filePath) {
    return false
  }

  await writeTextFile(filePath, JSON.stringify(backup, null, 2))

  return true
}

function validateBackup(value: unknown): HobbylogBackup {
  if (!value || typeof value !== 'object') {
    throw new Error('The selected file is not a valid Hobbylog backup.')
  }

  const backup = value as Record<string, unknown>

  if (
    backup.app !== 'Hobbylog' ||
    backup.version !== 1 ||
    typeof backup.exportedAt !== 'string' ||
    Number.isNaN(Date.parse(backup.exportedAt))
  ) {
    throw new Error('This file is not a supported Hobbylog backup.')
  }

  if (!backup.data || typeof backup.data !== 'object') {
    throw new Error('The backup is missing its data.')
  }

  const data = backup.data as Record<string, unknown>

  if (
    !Array.isArray(data.hobbies) ||
    !Array.isArray(data.sessions) ||
    !Array.isArray(data.timerState)
  ) {
    throw new Error('The backup is missing one or more required data sections.')
  }

  const hobbies = data.hobbies as HobbyRow[]
  const sessions = data.sessions as SessionRow[]
  const timerState = data.timerState as TimerStateRow[]

  const hobbyIds = new Set<string>()

  for (const hobby of hobbies) {
    if (
      !hobby ||
      typeof hobby.id !== 'string' ||
      !hobby.id.trim() ||
      hobbyIds.has(hobby.id) ||
      typeof hobby.name !== 'string' ||
      !hobby.name.trim() ||
      typeof hobby.description !== 'string' ||
      typeof hobby.color !== 'string' ||
      typeof hobby.icon !== 'string' ||
      typeof hobby.created_at !== 'string' ||
      Number.isNaN(Date.parse(hobby.created_at)) ||
      ![0, 1].includes(hobby.archived)
    ) {
      throw new Error('The backup contains an invalid hobby record.')
    }

    hobbyIds.add(hobby.id)
  }

  const sessionIds = new Set<string>()

  for (const session of sessions) {
    if (
      !session ||
      typeof session.id !== 'string' ||
      !session.id.trim() ||
      sessionIds.has(session.id) ||
      typeof session.hobby_id !== 'string' ||
      !hobbyIds.has(session.hobby_id) ||
      !['pomodoro', 'stopwatch'].includes(session.mode) ||
      typeof session.started_at !== 'string' ||
      typeof session.ended_at !== 'string' ||
      Number.isNaN(Date.parse(session.started_at)) ||
      Number.isNaN(Date.parse(session.ended_at)) ||
      Date.parse(session.ended_at) < Date.parse(session.started_at) ||
      !Number.isInteger(session.duration_seconds) ||
      session.duration_seconds < 0 ||
      typeof session.notes !== 'string'
    ) {
      throw new Error('The backup contains an invalid session record.')
    }

    sessionIds.add(session.id)
  }

  if (timerState.length > 1) {
    throw new Error('The backup contains invalid timer state data.')
  }

  for (const timer of timerState) {
    if (
      !timer ||
      timer.id !== 1 ||
      typeof timer.state_json !== 'string' ||
      typeof timer.saved_at !== 'string' ||
      Number.isNaN(Date.parse(timer.saved_at))
    ) {
      throw new Error('The backup contains invalid timer state data.')
    }

    try {
      JSON.parse(timer.state_json)
    } catch {
      throw new Error('The backup contains corrupted timer state data.')
    }
  }

  return value as HobbylogBackup
}

export async function importBackup(): Promise<boolean> {
  const selectedFile = await open({
    title: 'Select Hobbylog Backup',
    multiple: false,
    directory: false,
    filters: [
      {
        name: 'Hobbylog Backup',
        extensions: ['json'],
      },
    ],
  })

  if (!selectedFile || Array.isArray(selectedFile)) {
    return false
  }

  const fileContents = await readTextFile(selectedFile)

  let parsedBackup: unknown

  try {
    parsedBackup = JSON.parse(fileContents)
  } catch {
    throw new Error('The selected file is not valid JSON.')
  }

  const backup = validateBackup(parsedBackup)

  const confirmed = window.confirm(
    `Restore this Hobbylog backup from ${new Date(backup.exportedAt).toLocaleString()}?\n\nThis will replace all current hobbies, sessions, and timer state. You must save a safety backup of your current data before continuing.`,
  )

  if (!confirmed) {
    return false
  }

  const safetyBackupCreated = await exportBackup()

  if (!safetyBackupCreated) {
    return false
  }

  await initializeDatabase()
  const db = await getDatabase()

  let transactionStarted = false

  try {
    await db.execute('BEGIN TRANSACTION')
    transactionStarted = true

    await db.execute('DELETE FROM sessions')
    await db.execute('DELETE FROM timer_state')
    await db.execute('DELETE FROM hobbies')

    for (const hobby of backup.data.hobbies) {
      await db.execute(
        `INSERT INTO hobbies (
          id, name, description, color, icon, created_at, archived
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          hobby.id,
          hobby.name,
          hobby.description,
          hobby.color,
          hobby.icon,
          hobby.created_at,
          hobby.archived,
        ],
      )
    }

    for (const session of backup.data.sessions) {
      await db.execute(
        `INSERT INTO sessions (
          id, hobby_id, mode, started_at, ended_at,
          duration_seconds, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          session.id,
          session.hobby_id,
          session.mode,
          session.started_at,
          session.ended_at,
          session.duration_seconds,
          session.notes,
        ],
      )
    }

    for (const timer of backup.data.timerState) {
      await db.execute(
        `INSERT INTO timer_state (id, state_json, saved_at)
         VALUES (?, ?, ?)`,
        [timer.id, timer.state_json, timer.saved_at],
      )
    }

    await db.execute('COMMIT')
    transactionStarted = false

    return true
  } catch (error) {
    if (transactionStarted) {
      try {
        await db.execute('ROLLBACK')
      } catch (rollbackError) {
        console.error('Database rollback failed:', rollbackError)
      }
    }

    throw error
  }
}
