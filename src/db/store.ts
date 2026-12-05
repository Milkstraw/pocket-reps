// In-memory copy of what the screens need, loaded once at boot so sessions start instantly.
import type { Card, Lesson, PhaseId } from '../content/schema'
import { manifest } from '../content/loader'
import { syncContent } from '../content/sync'
import { dayKey, dayStart } from '../game/day'
import { rules } from '../game/rules'
import { buildQueue, type SessionKind } from '../srs/queue'
import { isNew, newState, review, type Grade, type SrsState } from '../srs/scheduler'
import { db, getMeta } from './db'

export const phaseOrder = manifest.phases.map((p) => p.id)

export const store = {
  cards: [] as Card[],
  byId: new Map<string, Card>(),
  lessons: [] as Lesson[],
  states: new Map<string, SrsState>(),
  reads: new Set<string>(),
  currentPhase: 'warm-up' as PhaseId,
  newToday: 0,
  newTodayKey: '',
}

export async function boot() {
  await syncContent()
  const [cards, lessons, states, reads, phase, newToday] = await Promise.all([
    db.cards.toArray(),
    db.lessons.toArray(),
    db.states.toArray(),
    db.reads.toArray(),
    getMeta<PhaseId>('currentPhase', 'warm-up'),
    db.reviews.where('reviewedAt').aboveOrEqual(dayStart()).filter((r) => r.wasNew).count(),
  ])
  Object.assign(store, {
    cards,
    byId: new Map(cards.map((c) => [c.id, c])),
    lessons,
    states: new Map(states.map((s) => [s.cardId, s])),
    reads: new Set(reads.map((r) => r.lessonId)),
    currentPhase: phase,
    newToday,
    newTodayKey: dayKey(),
  })
}

function rollDay() {
  if (store.newTodayKey !== dayKey()) Object.assign(store, { newToday: 0, newTodayKey: dayKey() })
}

export const newLeftToday = () => (rollDay(), Math.max(0, rules.newCardsPerDay - store.newToday))
export const dueCount = (now = new Date()) => [...store.states.values()].filter((s) => !isNew(s) && s.due <= now).length

/** Next unread lesson in the current phase, in topic order. */
export function nextLesson(): Lesson | undefined {
  const phase = manifest.phases.find((p) => p.id === store.currentPhase)!
  const order = (l: Lesson) => phase.topics.findIndex((t) => t.slug === l.topic) * 1000 + store.lessons.indexOf(l)
  return store.lessons.filter((l) => l.phase === store.currentPhase && !store.reads.has(l.id)).sort((a, b) => order(a) - order(b))[0]
}

export function startSession(kind: SessionKind) {
  const lesson = kind === 'deep' ? nextLesson() : undefined
  const queue = buildQueue(kind, {
    cards: store.cards, states: store.states, now: new Date(), newLeftToday: newLeftToday(),
    phaseOrder, currentPhase: store.currentPhase, lesson,
  }).filter((id) => store.byId.has(id))
  return { queue, lesson }
}

export async function answer(cardId: string, grade: Grade, elapsedMs: number) {
  const now = new Date()
  const prev = store.states.get(cardId) ?? newState(cardId, now)
  const wasNew = isNew(prev)
  const next = review(prev, grade, now)
  store.states.set(cardId, next)
  if (wasNew) (rollDay(), store.newToday++)
  await db.transaction('rw', db.states, db.reviews, async () => {
    await db.states.put(next)
    await db.reviews.add({ cardId, rating: grade, reviewedAt: now, elapsedMs, wasNew })
  })
}

export async function markRead(lessonId: string) {
  store.reads.add(lessonId)
  await db.reads.put({ lessonId, readAt: new Date() })
}
