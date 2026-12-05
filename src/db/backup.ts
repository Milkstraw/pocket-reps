// Export, import and reset. A backup holds everything the user made; repo content and imported books are left out
// (content comes back with the app, and book text stays on the device).
import type { Card } from '../content/schema'
import { dayKey } from '../game/day'
import type { GameState } from '../game/game'
import type { SrsState } from '../srs/scheduler'
import { db, setMeta, type CheckIn, type FocusLog, type LessonRead, type Meta, type ReviewLog } from './db'

export type Backup = {
  format: 'pocket-reps-backup'; version: 1; exportedAt: string
  cards: Card[]; states: SrsState[]; reviews: ReviewLog[]; reads: LessonRead[]; focus: FocusLog[]; checkins: CheckIn[]; meta: Meta[]
}
const TABLES = ['cards', 'states', 'reviews', 'reads', 'focus', 'checkins', 'meta'] as const
const KEEP_META = new Set(['contentHash']) // belongs to this install, not to the user

export async function snapshot(now = new Date()): Promise<Backup> {
  const [cards, states, reviews, reads, focus, checkins, meta] = await Promise.all([
    db.cards.filter((c) => !!c.userCreated).toArray(), db.states.toArray(), db.reviews.toArray(), db.reads.toArray(),
    db.focus.toArray(), db.checkins.toArray(), db.meta.filter((m) => !KEEP_META.has(m.key)).toArray(),
  ])
  return { format: 'pocket-reps-backup', version: 1, exportedAt: now.toISOString(), cards, states, reviews, reads, focus, checkins, meta }
}

export const toJson = (b: Backup) => JSON.stringify(b)

const DATES = new Set(['due', 'last_review', 'reviewedAt', 'readAt', 'at']) // every Date field in the tables above
/** Parse and check a backup file. Timestamps come back as Dates, as they were saved. */
export function parseBackup(text: string): Backup {
  let b: Backup
  try { b = JSON.parse(text, (k, v) => (DATES.has(k) && typeof v === 'string' ? new Date(v) : v)) }
  catch { throw new Error("This file isn't valid JSON.") }
  if (b?.format !== 'pocket-reps-backup') throw new Error("This file isn't a Pocket Reps backup.")
  if (b.version !== 1) throw new Error('This backup comes from a newer version of Pocket Reps. Update the app first.')
  for (const t of TABLES) if (!Array.isArray(b[t])) throw new Error(`This backup is damaged: ${t} is missing.`)
  return b
}

/** What a backup holds, for the preview before importing. */
export function describe(b: Backup) {
  const game = b.meta.find((m) => m.key === 'game')?.value as Partial<GameState> | undefined
  return {
    exportedAt: new Date(b.exportedAt), xp: game?.xp ?? 0, streak: game?.streak ?? 0, badges: Object.keys(game?.badges ?? {}).length,
    cards: b.cards.length, reviews: b.reviews.length, reads: b.reads.length, focus: b.focus.length, checkins: b.checkins.length,
  }
}

/** Replace all user data with the backup's. Repo content and books are untouched. Reload the app afterwards. */
export async function restore(b: Backup) {
  await db.transaction('rw', TABLES.map((t) => db[t]), async () => {
    await db.cards.filter((c) => !!c.userCreated).delete()
    await Promise.all([db.states.clear(), db.reviews.clear(), db.reads.clear(), db.focus.clear(), db.checkins.clear(),
      db.meta.filter((m) => !KEEP_META.has(m.key)).delete()])
    await Promise.all([db.cards.bulkPut(b.cards), db.states.bulkPut(b.states), db.reviews.bulkPut(b.reviews), db.reads.bulkPut(b.reads),
      db.focus.bulkPut(b.focus), db.checkins.bulkPut(b.checkins), db.meta.bulkPut(b.meta)])
  })
}

export const reset = () => restore({ format: 'pocket-reps-backup', version: 1, exportedAt: '', cards: [], states: [], reviews: [], reads: [], focus: [], checkins: [], meta: [] })

/** Save a backup file: the share sheet on iPhone ("Save to Files"), a download elsewhere. Returns false if cancelled. */
export async function exportBackup(): Promise<boolean> {
  const now = new Date()
  const file = new File([toJson(await snapshot(now))], `pocket-reps-backup-${dayKey(now)}.json`, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }) }
    catch (e) { if ((e as Error).name === 'AbortError') return false; throw e }
  } else {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name })
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  await setMeta('lastBackup', +now)
  return true
}
