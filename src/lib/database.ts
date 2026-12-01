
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
}
