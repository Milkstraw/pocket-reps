// In-memory copy of what the screens need, loaded once at boot so sessions start instantly.
import type { Card, Lesson, PhaseId } from '../content/schema'
import { manifest } from '../content/loader'
import { syncContent } from '../content/sync'
import { dayKey, dayStart } from '../game/day'
import { award, cardXp, goalMet, meetGoal, newGame, recordSession, settle, type Badge, type GameState } from '../game/game'
import { rules } from '../game/rules'
import { buildQueue, type SessionKind } from '../srs/queue'
import { isMastered, isNew, newState, review, type Grade, type SrsState } from '../srs/scheduler'
import { db, getMeta, setMeta } from './db'

export const phaseOrder = manifest.phases.map((p) => p.id)

export const store = {
  cards: [] as Card[],
  byId: new Map<string, Card>(),
  lessons: [] as Lesson[],
  states: new Map<string, SrsState>(),
  reads: new Set<string>(),
  currentPhase: 'warm-up' as PhaseId,
  newToday: 0,
  reviewsToday: 0,
  lessonsToday: 0,
  totalReviews: 0,
  newTodayKey: '',
  game: newGame(),
  pinned: [] as string[],
}

export async function boot() {
  await syncContent()
  const today = dayStart()
  const [cards, lessons, states, reads, phase, todays, totalReviews, game, pinned] = await Promise.all([
    db.cards.toArray(),
    db.lessons.toArray(),
    db.states.toArray(),
    db.reads.toArray(),
    getMeta<PhaseId>('currentPhase', 'warm-up'),
    db.reviews.where('reviewedAt').aboveOrEqual(today).toArray(),
    db.reviews.count(),
    getMeta<GameState>('game', newGame()),
    getMeta<string[]>('pinned', []),
  ])
  Object.assign(store, {
    cards,
    byId: new Map(cards.map((c) => [c.id, c])),
    lessons,
    states: new Map(states.map((s) => [s.cardId, s])),
    reads: new Set(reads.map((r) => r.lessonId)),
    currentPhase: phase,
    newToday: todays.filter((r) => r.wasNew).length,
    reviewsToday: todays.length,
    lessonsToday: reads.filter((r) => r.readAt >= today).length,
    totalReviews,
    newTodayKey: dayKey(),
    game: settle({ ...newGame(), ...game }, dayKey()),
    pinned,
  })
  void saveGame()
}

const saveGame = () => setMeta('game', store.game).catch((e) => console.error('save game failed', e))

function rollDay() {
  if (store.newTodayKey === dayKey()) return
  Object.assign(store, { newToday: 0, reviewsToday: 0, lessonsToday: 0, newTodayKey: dayKey(), game: settle(store.game, dayKey()) })
  void saveGame()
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
    phaseOrder, currentPhase: store.currentPhase, lesson, pinned: store.pinned,
  }).filter((id) => store.byId.has(id))
  return { queue, lesson }
}

/** Record an answer and return the XP it earned (including the daily-goal bonus). `combo` is the combo after this answer. */
export function answer(cardId: string, grade: Grade, elapsedMs: number, combo: number): number {
  const now = new Date()
  const prev = store.states.get(cardId) ?? newState(cardId, now)
  const wasNew = isNew(prev)
  const next = review(prev, grade, now)
  rollDay()
  store.states.set(cardId, next)
  if (wasNew) store.newToday++
  store.reviewsToday++
  store.totalReviews++
  const xp = gain(cardXp(grade, combo))
  db.transaction('rw', db.states, db.reviews, async () => {
    await db.states.put(next)
    await db.reviews.add({ cardId, rating: grade, reviewedAt: now, elapsedMs, wasNew })
  }).catch((e) => console.error('save review failed', e))
  return xp
}

/** Mark a lesson read; returns the XP earned (none for a re-read). */
export function markRead(lessonId: string): number {
  if (store.reads.has(lessonId)) return 0
  rollDay()
  store.reads.add(lessonId)
  store.lessonsToday++
  db.reads.put({ lessonId, readAt: new Date() }).catch((e) => console.error('save read failed', e))
  return gain(rules.xp.lesson)
}

/** Add XP, then the daily-goal bonus if this pushed today over the goal. Returns the total added. */
function gain(xp: number) {
  const before = store.game.xp
  store.game = { ...store.game, xp: before + xp }
  if (goalMet(store.reviewsToday, store.lessonsToday)) store.game = meetGoal(store.game, dayKey())
  void saveGame()
  return store.game.xp - before
}

export const goalDoneToday = () => (rollDay(), store.game.goalDay === dayKey())

/** Count a finished session and return any badges it earned. */
export function finishSession(r: { kind: string; reviewed: number; correct: number; bestCombo: number }): Badge[] {
  store.game = recordSession(store.game, r, new Date())
  return checkBadges()
}

function checkBadges(): Badge[] {
  const [g, fresh] = award(store.game, { reviews: store.totalReviews, lessons: store.reads.size }, dayKey())
  store.game = g
  void saveGame()
  return fresh
}

/** Put unseen cards first in line for new cards. Returns how many were added. */
export function pin(ids: string[]): number {
  const add = ids.filter((id) => isNew(store.states.get(id)) && !store.pinned.includes(id))
  store.pinned = [...store.pinned.filter((id) => isNew(store.states.get(id))), ...add]
  setMeta('pinned', store.pinned).catch((e) => console.error('save pinned failed', e))
  return add.length
}
export const isPinned = (id: string) => store.pinned.includes(id)

/** Save a card made in the app; it goes first in line. Returns XP and any badges earned. */
export async function addCard(c: Card): Promise<{ xp: number; badges: Badge[] }> {
  await db.cards.put(c)
  store.cards.push(c)
  store.byId.set(c.id, c)
  pin([c.id])
  store.game = { ...store.game, created: store.game.created + 1 }
  const xp = gain(rules.xp.cardCreated)
  return { xp, badges: checkBadges() }
}

export type CardStatus = 'new' | 'due' | 'learning' | 'mastered'
export function cardStatus(id: string, now = new Date()): CardStatus {
  const s = store.states.get(id)
  if (isNew(s)) return 'new'
  if (s!.due <= now) return 'due'
  return isMastered(s) ? 'mastered' : 'learning'
}

/** Share of a topic's cards with stability above 21 days, 0-100. */
export function mastery(phase: PhaseId, topic: string) {
  const cards = store.cards.filter((c) => c.phase === phase && c.topic === topic)
  return cards.length ? Math.round((cards.filter((c) => isMastered(store.states.get(c.id))).length / cards.length) * 100) : 0
}
