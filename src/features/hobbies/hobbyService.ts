import { getDatabase, initializeDatabase } from '../../lib/database'
import type {
  Hobby,
  CreateHobbyInput,
  UpdateHobbyInput,
} from '../../types/hobby'

interface HobbyRow {
  id: string
  name: string
  description: string
  color: string
  icon: Hobby['icon']
  created_at: string
  archived: number
}

function mapHobbyRow(row: HobbyRow): Hobby {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    icon: row.icon,
    createdAt: row.created_at,
    archived: row.archived === 1,
  }
}

export async function getActiveHobbies(): Promise<Hobby[]> {
  await initializeDatabase()

  const db = await getDatabase()

  const rows = await db.select<HobbyRow[]>(
    'SELECT * FROM hobbies WHERE archived = 0 ORDER BY created_at DESC'
  )

  return rows.map(mapHobbyRow)
}


export async function getAllHobbies(): Promise<Hobby[]> {
  await initializeDatabase()

  const db = await getDatabase()

  const rows = await db.select<HobbyRow[]>(
    'SELECT * FROM hobbies ORDER BY created_at DESC',
  )

  return rows.map(mapHobbyRow)
}

export async function createHobby(
  input: CreateHobbyInput
): Promise<Hobby> {
  await initializeDatabase()

  const db = await getDatabase()

  const hobby: Hobby = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    description: input.description.trim(),
    color: input.color,
    icon: input.icon,
    createdAt: new Date().toISOString(),
    archived: false,
  }

  await db.execute(
    `INSERT INTO hobbies
      (id, name, description, color, icon, created_at, archived)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      hobby.id,
      hobby.name,
      hobby.description,
      hobby.color,
      hobby.icon,
      hobby.createdAt,
      0,
    ]
  )

  return hobby
}

export async function updateHobby(
  id: string,
  input: UpdateHobbyInput
): Promise<void> {
  await initializeDatabase()

  const db = await getDatabase()

  await db.execute(
    `UPDATE hobbies
     SET name = ?, description = ?, color = ?, icon = ?
     WHERE id = ? AND archived = 0`,
    [
      input.name,
      input.description,
      input.color,
      input.icon,
      id,
    ]
  )
}


export async function archiveHobby(id: string): Promise<void> {
  await initializeDatabase()

  const db = await getDatabase()

  await db.execute(
    'UPDATE hobbies SET archived = 1 WHERE id = ?',
    [id]
  )
}

export async function restoreHobby(id: string): Promise<void> {
  await initializeDatabase()

  const db = await getDatabase()

  await db.execute(
    'UPDATE hobbies SET archived = 0 WHERE id = ?',
    [id]
  )
}


export async function getArchivedHobbies(): Promise<Hobby[]> {
  await initializeDatabase()

  const db = await getDatabase()

  const rows = await db.select<HobbyRow[]>(
    'SELECT * FROM hobbies WHERE archived = 1 ORDER BY created_at DESC'
  )

  return rows.map(mapHobbyRow)
}
