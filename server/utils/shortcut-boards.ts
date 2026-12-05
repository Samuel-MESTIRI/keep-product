import { asc, eq } from 'drizzle-orm'
import type { Db } from './db'

export const NO_BOARD = 'Sans liste'

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim()

/**
 * Choix proposés par le Raccourci, sous la forme { "Maison · Salon": 1, … }.
 * Avec un seul projet, juste le nom de la liste (« Salon »). Deux listes au
 * même libellé sont distinguées par « (2) » pour qu'aucune ne soit perdue.
 */
export async function shortcutChoices(db: Db, userId: string) {
  const rows = await db.select({
    id: schema.boards.id,
    name: schema.boards.name,
    project: schema.projects.name,
  }).from(schema.boards)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.boards.projectId))
    .where(eq(schema.boards.userId, userId))
    .orderBy(asc(schema.projects.position), asc(schema.projects.id), asc(schema.boards.position), asc(schema.boards.id))

  const several = new Set(rows.map(r => r.project)).size > 1
  const choices: Record<string, number> = {}
  for (const r of rows) {
    const label = several ? `${r.project} · ${r.name}` : r.name
    let key = label
    for (let n = 2; key in choices || key === NO_BOARD; n++) key = `${label} (${n})`
    choices[key] = r.id
  }
  choices[NO_BOARD] = 0
  return { choices, rows }
}

/**
 * Liste désignée par le Raccourci : son numéro, son libellé tel que proposé
 * (« Maison · Salon »), ou simplement son nom (« Salon », anciens Raccourcis),
 * sans tenir compte des majuscules ni des accents. Vide, 0 ou « Sans liste » : aucune.
 */
export async function resolveShortcutBoard(db: Db, userId: string, value: string): Promise<number[]> {
  const choice = value.trim()
  if (!choice || choice === '0' || norm(choice) === norm(NO_BOARD)) return []
  if (/^\d+$/.test(choice)) return ownBoardIds(db, userId, [Number(choice)])

  const { choices, rows } = await shortcutChoices(db, userId)
  const key = Object.keys(choices).find(k => norm(k) === norm(choice))
  if (key) return choices[key] ? [choices[key]] : []
  const byName = rows.find(r => norm(r.name) === norm(choice))
  return byName ? [byName.id] : []
}
