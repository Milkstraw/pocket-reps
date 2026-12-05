import Dexie, { type Table } from 'dexie'
import type { Chunk } from '../book/clean'
import type { Card, Lesson } from '../content/schema'
import type { Grade, SrsState } from '../srs/scheduler'

export type ReviewLog = { id?: number; cardId: string; rating: Grade; reviewedAt: Date; elapsedMs: number; wasNew: boolean }
export type LessonRead = { lessonId: string; readAt: Date }
export type Meta = { key: string; value: unknown }
/** A book imported from a PDF on this device. Its text never leaves the device. */
export type Book = { id: string; title: string; chunks: Chunk[]; pos: number; addedAt: Date; readAt?: Date }
export type FocusLog = { id?: number; at: Date; minutes: number; note?: string }
export type CheckIn = { week: string; at: Date; hours: number; built: string; nights: string }

class PocketDB extends Dexie {
  cards!: Table<Card, string>
  lessons!: Table<Lesson, string>
  states!: Table<SrsState, string>
  reviews!: Table<ReviewLog, number>
  reads!: Table<LessonRead, string>
  meta!: Table<Meta, string>
  books!: Table<Book, string>
  focus!: Table<FocusLog, number>
  checkins!: Table<CheckIn, string>
  constructor() {
    super('pocket-reps')
    this.version(1).stores({
      cards: 'id, phase, topic',
      lessons: 'id, phase, topic',
      states: 'cardId, due',
      reviews: '++id, cardId, reviewedAt',
      reads: 'lessonId',
      meta: 'key',
    })
    this.version(2).stores({ books: 'id', focus: '++id, at', checkins: 'week' })
  }
}

export const db = new PocketDB()

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  return ((await db.meta.get(key))?.value as T) ?? fallback
}
export const setMeta = (key: string, value: unknown) => db.meta.put({ key, value })
