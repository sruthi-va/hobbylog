
import Database from '@tauri-apps/plugin-sql'

let databasePromise: Promise<Database> | null = null

export function getDatabase(): Promise<Database> {
  if (!databasePromise) {
    databasePromise = Database.load('sqlite:hobbylog.db')
  }

  return databasePromise
}

export async function initializeDatabase(): Promise<void> {
  const db = await getDatabase()

  await db.execute(`
    CREATE TABLE IF NOT EXISTS hobbies (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL CHECK (length(trim(name)) > 0),
      description TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL,
      icon TEXT NOT NULL,
      created_at TEXT NOT NULL,
      archived INTEGER NOT NULL DEFAULT 0
        CHECK (archived IN (0, 1))
    )
  `)

  await db.execute(`
    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY NOT NULL,
      hobby_id TEXT NOT NULL,
      mode TEXT NOT NULL CHECK (mode IN ('pomodoro', 'stopwatch')),
      started_at TEXT NOT NULL,
      ended_at TEXT NOT NULL,
      duration_seconds INTEGER NOT NULL CHECK (duration_seconds >= 0),
      notes TEXT NOT NULL DEFAULT '',
      FOREIGN KEY (hobby_id) REFERENCES hobbies(id)
        ON DELETE RESTRICT
    )
  `)

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_sessions_hobby_id
    ON sessions(hobby_id)
  `)

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_sessions_started_at
    ON sessions(started_at)
  `)


  await db.execute(`
    CREATE TABLE IF NOT EXISTS timer_state (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      state_json TEXT NOT NULL,
      saved_at TEXT NOT NULL
    )
  `)

}
