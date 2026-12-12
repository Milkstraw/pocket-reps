// In-memory copy of what the screens need, loaded once at boot so sessions start instantly.
import type { Card, Lesson, PhaseId } from '../content/schema'
import { manifest } from '../content/loader'
import { syncContent } from '../content/sync'
import { dayKey, dayStart } from '../game/day'
import {
  award, bossPassed, cardXp, focusXp, goalCards, goalMet, meetGoal, newGame, recordSession, settle, startMinWeek, weekOf,
  type Badge, type GameState,
} from '../game/game'
import { rules } from '../game/rules'
import { buildQueue, type SessionKind } from '../srs/queue'
import { isMastered, isNew, newState, review, type Grade, type SrsState } from '../srs/scheduler'
import { db, getMeta, setMeta } from './db'

export const phaseOrder = manifest.phases.map((p) => p.id)

export type Settings = { goalCards: number; newPerDay: number; sound: boolean; haptics: boolean }
export const defaultSettings: Settings = { goalCards: rules.dailyGoal.cards, newPerDay: rules.newCardsPerDay, sound: false, haptics: true }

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
  focusToday: 0, // minutes
  lastCheckIn: '', // week key of the latest check-in
  totalReviews: 0,
  newTodayKey: '',
  game: newGame(),
  pinned: [] as string[],
  settings: defaultSettings,
  lastBackup: null as number | null,
  firstUse: null as number | null, // first review, for the backup reminder
}

export async function boot() {
  await syncContent()
  const today = dayStart()
  const [cards, lessons, states, reads, phase, todays, totalReviews, game, pinned, focusToday, lastCheckIn, settings, lastBackup, first] = await Promise.all([
    db.cards.toArray(),
    db.lessons.toArray(),
    db.states.toArray(),
    db.reads.toArray(),
    getMeta<PhaseId>('currentPhase', 'warm-up'),
    db.reviews.where('reviewedAt').aboveOrEqual(today).toArray(),
    db.reviews.count(),
    getMeta<GameState>('game', newGame()),
    getMeta<string[]>('pinned', []),
    db.focus.where('at').aboveOrEqual(today).toArray(),
    db.checkins.orderBy('week').last(),
    getMeta<Partial<Settings>>('settings', {}),
    getMeta<number | null>('lastBackup', null),
    db.reviews.orderBy('reviewedAt').first(),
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
    focusToday: focusToday.reduce((n, f) => n + f.minutes, 0),
    lastCheckIn: lastCheckIn?.week ?? '',
    totalReviews,
    newTodayKey: dayKey(),
    game: settle({ ...newGame(), ...game }, dayKey()),
    pinned,
    settings: { ...defaultSettings, ...settings },
    lastBackup,
    firstUse: first ? +first.reviewedAt : null,
  })
  void saveGame()
}

const saveGame = () => setMeta('game', store.game).catch((e) => console.error('save game failed', e))

function rollDay() {
  if (store.newTodayKey === dayKey()) return
  Object.assign(store, { newToday: 0, reviewsToday: 0, lessonsToday: 0, focusToday: 0, newTodayKey: dayKey(), game: settle(store.game, dayKey()) })
  void saveGame()
}

export const newLeftToday = () => (rollDay(), Math.max(0, store.settings.newPerDay - store.newToday))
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
  if (goalMet(store.reviewsToday, store.lessonsToday, todayGoalCards())) store.game = meetGoal(store.game, dayKey())
  const added = store.game.xp - before
  const week = weekOf(dayKey())
  if (added) store.game = { ...store.game, weekXp: { ...store.game.weekXp, [week]: (store.game.weekXp[week] ?? 0) + added } }
  void saveGame()
  return added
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

export const todayGoalCards = () => (rollDay(), goalCards(store.game, dayKey(), store.settings.goalCards))

export function saveSettings(patch: Partial<Settings>) {
  store.settings = { ...store.settings, ...patch }
  setMeta('settings', store.settings).catch((e) => console.error('save settings failed', e))
  gain(0) // a lower goal can mean today's goal is already met
}

/** Manual override of the current phase: decides where new cards come from. */
export function setPhase(id: PhaseId) {
  store.currentPhase = id
  setMeta('currentPhase', id).catch((e) => console.error('save phase failed', e))
}

/** Days since the last export, or since first use if never exported; null before any study. */
export function daysSinceBackup(now = Date.now()) {
  const since = store.lastBackup ?? store.firstUse
  return since == null ? null : Math.floor((now - since) / 864e5)
}
export const backupDue = () => (daysSinceBackup() ?? 0) >= rules.backupReminderDays

/** Minimum-week mode: halve the daily card goal for 7 days, or end it early. */
export function setMinWeek(on: boolean) {
  rollDay()
  store.game = on ? startMinWeek(store.game, dayKey()) : { ...store.game, minWeekUntil: null }
  // Turning it on can mean today's goal is already met.
  gain(0)
}

// Focused time ---------------------------------------------------------------

/** Log focused study minutes. Returns XP (2 a minute, capped per day) and any badges earned. */
export async function logFocus(minutes: number, note: string, at = new Date()): Promise<{ xp: number; badges: Badge[] }> {
  rollDay()
  await db.focus.add({ at, minutes, note: note.trim() || undefined })
  const xp = gain(focusXp(store.focusToday, minutes))
  store.focusToday += minutes
  if (at.getHours() >= rules.focus.nightOwlHour) store.game = { ...store.game, nightOwl: store.game.nightOwl + 1 }
  return { xp, badges: checkBadges() }
}

/** Focus logs for the Monday-start week containing `day`. */
export async function weekFocus(day = dayKey()) {
  const monday = weekOf(day)
  const start = new Date(`${monday}T00:00:00`)
  start.setHours(rules.dayStartHour)
  const end = new Date(+start + 7 * 864e5)
  return db.focus.where('at').between(start, end, true, false).toArray()
}

export const focusTimer = {
  get: () => getMeta<number | null>('focusStart', null),
  start: () => setMeta('focusStart', Date.now()),
  clear: () => setMeta('focusStart', null),
}

// Weekly check-in ------------------------------------------------------------

export const thisWeek = () => weekOf(dayKey())
export const checkInDue = () => new Date().getDay() === 0 && store.lastCheckIn !== thisWeek()

export async function saveCheckIn(c: { hours: number; built: string; nights: string }) {
  const week = thisWeek()
  await db.checkins.put({ week, at: new Date(), ...c })
  store.lastCheckIn = week
}
export const checkIns = () => db.checkins.orderBy('week').reverse().toArray()

// Phase gates ----------------------------------------------------------------

export const gate = (phase: PhaseId) => store.game.gates[phase] ?? {}
function setGate(phase: PhaseId, patch: Partial<NonNullable<GameState['gates'][PhaseId]>>) {
  store.game = { ...store.game, gates: { ...store.game.gates, [phase]: { ...gate(phase), ...patch } } }
}

/** A phase's cards that count toward its boss quiz: every topic except optional ones. */
export function coreCards(phase: PhaseId) {
  const optional = new Set(manifest.phases.find((p) => p.id === phase)?.topics.filter((t) => t.optional).map((t) => t.slug))
  return store.cards.filter((c) => c.phase === phase && !optional.has(c.topic))
}

/** Share of a phase's core cards reviewed at least once, 0-100. */
export function phaseSeen(phase: PhaseId) {
  const cards = coreCards(phase)
  return { seen: cards.filter((c) => !isNew(store.states.get(c.id))).length, total: cards.length }
}

export type GateResult = { xp: number; badges: Badge[]; cleared?: PhaseId; next?: PhaseId }

/** Record a boss quiz attempt. The first pass gives the boss XP. */
export function recordBoss(phase: PhaseId, correct: number, total: number): GateResult & { passed: boolean; pct: number } {
  const passed = bossPassed(correct, total)
  const pct = Math.round((correct / total) * 100)
  const first = passed && !gate(phase).bossPassed
  setGate(phase, { bossLastAt: Date.now(), bossBest: Math.max(gate(phase).bossBest ?? 0, pct), ...(first ? { bossPassed: dayKey() } : {}) })
  const xp = first ? gain(rules.boss.xp) : (void saveGame(), 0)
  return { passed, pct, xp, ...clearIfDone(phase) }
}

/** Check or uncheck the real-world gate, with a note. */
export function setShipped(phase: PhaseId, done: boolean, note: string): GateResult {
  setGate(phase, { shipped: done ? (gate(phase).shipped ?? dayKey()) : undefined, note })
  void saveGame()
  return { xp: 0, ...clearIfDone(phase) }
}

/** Both gates done: the phase is cleared, and if it was the current phase, the next one becomes current. */
function clearIfDone(phase: PhaseId): Omit<GateResult, 'xp'> {
  const g = gate(phase)
  if (!g.bossPassed || !g.shipped || g.cleared) return { badges: checkBadges() }
  setGate(phase, { cleared: dayKey() })
  const next = phaseOrder[phaseOrder.indexOf(phase) + 1]
  if (phase === store.currentPhase && next) {
    store.currentPhase = next
    setMeta('currentPhase', next).catch((e) => console.error('save phase failed', e))
  }
  return { badges: checkBadges(), cleared: phase, next: phase === phaseOrder[phaseOrder.length - 1] ? undefined : next }
}
