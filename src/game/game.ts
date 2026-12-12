// Pure game rules: XP, levels, streaks, badges. The store applies them; tests cover them.
import type { Card, PhaseId } from '../content/schema'
import type { Grade } from '../srs/scheduler'
import { rules } from './rules'

export type GameState = {
  xp: number
  streak: number
  bestStreak: number
  freezes: number
  freezesUsed: number
  coveredDay: string | null // last day the streak covers (goal met or frozen)
  goalDay: string | null // last day the daily goal was met
  goalDays: number
  bestCombo: number
  sessions: number
  quick: number
  deep: number
  perfect: number // sessions of 10+ cards with no misses
  early: number // sessions finished before 7 a.m.
  created: number // cards made in the app
  nightOwl: number // focused sessions logged after 8 p.m.
  minWeekUntil: string | null // last day of minimum-week mode
  gates: Partial<Record<PhaseId, Gate>>
  badges: Record<string, string> // badge id -> day earned
  weekXp: Record<string, number> // Monday of the week -> XP earned that week
}

export const newGame = (): GameState => ({
  xp: 0, streak: 0, bestStreak: 0, freezes: 0, freezesUsed: 0, coveredDay: null, goalDay: null, goalDays: 0,
  bestCombo: 0, sessions: 0, quick: 0, deep: 0, perfect: 0, early: 0, created: 0, nightOwl: 0, minWeekUntil: null, gates: {}, badges: {}, weekXp: {},
})

/** XP for one answer, where `combo` is the combo after this answer. */
export function cardXp(grade: Grade, combo: number) {
  const base = rules.xp.review + (grade === 'good' || grade === 'easy' ? rules.xp.correct : 0)
  const mult = rules.combo.find((c) => combo >= c.at)?.mult ?? 1
  return Math.round(base * mult)
}

/** Total XP needed to reach level n (level 0 at the start). */
export const levelXp = (n: number) => Math.round((100 * n ** 1.5) / 10) * 10

export function levelFor(xp: number) {
  let level = 0
  while (xp >= levelXp(level + 1)) level++
  const rank = rules.ranks[Math.min(Math.floor(level / rules.levelsPerRank), rules.ranks.length - 1)]
  return { level, rank, from: levelXp(level), to: levelXp(level + 1) }
}

const DAY = 864e5
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY)
const prevDay = (d: string) => new Date(Date.parse(d) - DAY).toISOString().slice(0, 10)

/** Apply missed days: each one uses a freeze, or the streak resets if there aren't enough. */
export function settle(g: GameState, today: string): GameState {
  if (!g.coveredDay) return g
  const missed = daysBetween(g.coveredDay, today) - 1
  if (missed <= 0) return g
  if (g.freezes >= missed) return { ...g, freezes: g.freezes - missed, freezesUsed: g.freezesUsed + missed, coveredDay: prevDay(today) }
  return { ...g, streak: 0, coveredDay: null }
}

export type Gate = { bossBest?: number; bossLastAt?: number; bossPassed?: string; shipped?: string; note?: string; cleared?: string }

export const minWeekOn = (g: GameState, today: string) => !!g.minWeekUntil && today <= g.minWeekUntil
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10)
export const startMinWeek = (g: GameState, today: string): GameState => ({ ...g, minWeekUntil: addDays(today, rules.minWeek.days - 1) })

/** Cards needed for today's goal: halved in minimum-week mode. */
export const goalCards = (g: GameState, today: string, cards: number = rules.dailyGoal.cards) =>
  minWeekOn(g, today) ? Math.ceil(cards * rules.minWeek.goalFactor) : cards

export const goalMet = (reviewsToday: number, lessonsToday: number, cards: number = rules.dailyGoal.cards) =>
  reviewsToday >= cards || lessonsToday >= rules.dailyGoal.lessons

/** XP for logging focused minutes, given minutes already logged today: 2 per minute, capped per day. */
export function focusXp(minutesBefore: number, minutes: number) {
  const { xpPerMinute: r, xpCapPerDay: cap } = rules.focus
  return Math.min(cap, (minutesBefore + minutes) * r) - Math.min(cap, minutesBefore * r)
}

/** Monday of the week containing `day` (YYYY-MM-DD). Check-ins and weekly focus use Monday-start weeks. */
export function weekOf(day: string) {
  const dow = new Date(Date.parse(day)).getUTCDay() // 0 = Sunday
  return addDays(day, -((dow + 6) % 7))
}

/** The boss quiz unlocks once this share of a phase's cards has been reviewed at least once. */
export const bossUnlocked = (seen: number, total: number) => total > 0 && (seen / total) * 100 >= rules.boss.unlockPct
export const bossRetakeAt = (gate?: Gate) => (gate?.bossLastAt ?? 0) + rules.boss.retakeHours * 3600_000
export const bossPassed = (correct: number, total: number) => total > 0 && (correct / total) * 100 >= rules.boss.passPct

/** Up to 20 app-graded cards from the phase (no self-rated basic cards), weighted toward difficulty 2 and 3 (weighted sampling without replacement). */
export function bossCards(cards: Card[], rand = Math.random): Card[] {
  return cards
    .filter((c) => c.type !== 'basic')
    .map((c) => ({ c, key: rand() ** (1 / c.difficulty) }))
    .sort((a, b) => b.key - a.key)
    .slice(0, rules.boss.size)
    .map((x) => x.c)
}

/** Daily goal reached: extend the streak once per day, maybe earn a freeze, add the goal XP. */
export function meetGoal(g: GameState, today: string): GameState {
  g = settle(g, today)
  if (g.goalDay === today) return g
  const streak = g.streak + 1
  const earned = streak % rules.freezes.every === 0 ? 1 : 0
  return {
    ...g, streak, bestStreak: Math.max(g.bestStreak, streak),
    freezes: Math.min(rules.freezes.max, g.freezes + earned),
    coveredDay: today, goalDay: today, goalDays: g.goalDays + 1, xp: g.xp + rules.xp.goal,
  }
}

type Totals = { reviews: number; lessons: number }
export type Badge = { id: string; icon: string; name: string; desc: string; test: (g: GameState, t: Totals) => boolean }

const PHASES: [PhaseId, string][] = [['warm-up', 'Prove it'], ['phase-1', 'Build depth'], ['phase-2', 'Deploy for others'], ['phase-3', 'Search'], ['phase-4', 'Second wave']]

export const badges: Badge[] = [
  { id: 'first-rep', icon: '1', name: 'First Rep', desc: 'Finish your first session.', test: (g) => g.sessions >= 1 },
  { id: 'pocket-pro', icon: 'Q7', name: 'Pocket Pro', desc: 'Finish 7 Quick sessions.', test: (g) => g.quick >= 7 },
  { id: 'deep-diver', icon: 'D10', name: 'Deep Diver', desc: 'Finish 10 Deep sessions.', test: (g) => g.deep >= 10 },
  { id: 'week-warrior', icon: '7D', name: 'Week Warrior', desc: 'Reach a 7-day streak.', test: (g) => g.bestStreak >= 7 },
  { id: 'month-machine', icon: '30D', name: 'Month Machine', desc: 'Reach a 30-day streak.', test: (g) => g.bestStreak >= 30 },
  { id: 'saved', icon: 'ICE', name: 'Saved by the Freeze', desc: 'A streak freeze covered a missed day.', test: (g) => g.freezesUsed >= 1 },
  { id: 'goal-getter', icon: 'G10', name: 'Goal Getter', desc: 'Meet the daily goal 10 times.', test: (g) => g.goalDays >= 10 },
  { id: 'on-fire', icon: '×15', name: 'On Fire', desc: 'Get a 15-answer combo.', test: (g) => g.bestCombo >= 15 },
  { id: 'combo-breaker', icon: '×25', name: 'Combo Breaker', desc: 'Get a 25-answer combo.', test: (g) => g.bestCombo >= 25 },
  { id: 'perfect-ten', icon: '10/10', name: 'Perfect Ten', desc: 'Finish a session of 10+ cards with no misses.', test: (g) => g.perfect >= 1 },
  { id: 'early-bird', icon: 'AM', name: 'Early Bird', desc: 'Finish a session before 7 a.m.', test: (g) => g.early >= 1 },
  { id: 'card-smith', icon: 'C25', name: 'Card Smith', desc: 'Create 25 of your own cards.', test: (g) => g.created >= 25 },
  { id: 'night-owl', icon: 'PM', name: 'Night Owl', desc: 'Log 10 focused sessions after 8 p.m.', test: (g) => g.nightOwl >= 10 },
  { id: 'century', icon: '100', name: 'Century', desc: 'Review 100 cards.', test: (_, t) => t.reviews >= 100 },
  { id: 'thousand', icon: '1K', name: 'Thousand Reps', desc: 'Review 1,000 cards.', test: (_, t) => t.reviews >= 1000 },
  { id: 'bookworm', icon: 'L5', name: 'Bookworm', desc: 'Read 5 lessons.', test: (_, t) => t.lessons >= 5 },
  { id: 'scholar', icon: 'L15', name: 'Scholar', desc: 'Read 15 lessons.', test: (_, t) => t.lessons >= 15 },
  { id: 'committer', icon: 'R2', name: 'Committer', desc: `Reach level ${rules.levelsPerRank} and the second rank.`, test: (g) => levelFor(g.xp).level >= rules.levelsPerRank },
  ...PHASES.flatMap(([id, name]): Badge[] => [
    { id: `gatekeeper-${id}`, icon: 'B', name: `Gatekeeper: ${name}`, desc: `Pass the ${name} boss quiz.`, test: (g) => !!g.gates[id]?.bossPassed },
    { id: `shipped-${id}`, icon: 'S', name: `Shipped It: ${name}`, desc: `Check off the ${name} real-world gate.`, test: (g) => !!g.gates[id]?.shipped },
  ]),
]

/** Award any badges newly earned. Returns the new state and the badges just earned. */
export function award(g: GameState, t: Totals, today: string): [GameState, Badge[]] {
  const fresh = badges.filter((b) => !g.badges[b.id] && b.test(g, t))
  if (!fresh.length) return [g, []]
  return [{ ...g, badges: { ...g.badges, ...Object.fromEntries(fresh.map((b) => [b.id, today])) } }, fresh]
}

/** Count a finished session toward the session badges. */
export function recordSession(g: GameState, s: { kind: string; reviewed: number; correct: number; bestCombo: number }, now: Date): GameState {
  return {
    ...g,
    sessions: g.sessions + 1,
    quick: g.quick + (s.kind === 'quick' ? 1 : 0),
    deep: g.deep + (s.kind === 'deep' ? 1 : 0),
    perfect: g.perfect + (s.reviewed >= 10 && s.correct === s.reviewed ? 1 : 0),
    early: g.early + (now.getHours() < 7 && s.reviewed > 0 ? 1 : 0),
    bestCombo: Math.max(g.bestCombo, s.bestCombo),
  }
}
