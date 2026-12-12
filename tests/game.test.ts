import { describe, expect, it } from 'vitest'
import type { Card } from '../src/content/schema'
import {
  award, bossCards, bossPassed, bossUnlocked, cardXp, daysBetween, focusXp, goalCards, goalMet, levelFor, levelXp, meetGoal, minWeekOn,
  newGame, recordSession, settle, startMinWeek, weekOf,
} from '../src/game/game'

describe('XP', () => {
  it('pays 5 per review, 10 when correct', () => {
    expect(cardXp('again', 0)).toBe(5)
    expect(cardXp('hard', 1)).toBe(5)
    expect(cardXp('good', 1)).toBe(10)
    expect(cardXp('easy', 4)).toBe(10)
  })
  it('combo multiplies card XP: ×1.5 from 5, ×2 from 15', () => {
    expect(cardXp('good', 5)).toBe(15)
    expect(cardXp('good', 14)).toBe(15)
    expect(cardXp('good', 15)).toBe(20)
    expect(cardXp('hard', 15)).toBe(10)
  })
})

describe('levels', () => {
  it('level n needs 100 × n^1.5, rounded to 10', () => {
    expect([1, 2, 3, 5, 25].map(levelXp)).toEqual([100, 280, 520, 1120, 12500])
  })
  it('maps XP to level and rank', () => {
    expect(levelFor(0)).toMatchObject({ level: 0, rank: 'Script Kid', from: 0, to: 100 })
    expect(levelFor(279).level).toBe(1)
    expect(levelFor(280).level).toBe(2)
    expect(levelFor(1120)).toMatchObject({ level: 5, rank: 'Committer' })
    expect(levelFor(1e9).rank).toBe('Forward Deployed')
  })
})

describe('streak', () => {
  const met = (days: string[], g = newGame()) => days.reduce(meetGoal, g)

  it('goal met on consecutive days extends the streak, once per day', () => {
    const g = met(['2026-12-07', '2026-12-07', '2026-12-08'])
    expect(g).toMatchObject({ streak: 2, goalDays: 2, xp: 100 })
  })
  it('daily goal is 10 cards or 1 lesson', () => {
    expect(goalMet(9, 0)).toBe(false)
    expect(goalMet(10, 0)).toBe(true)
    expect(goalMet(0, 1)).toBe(true)
  })
  it('earns a freeze every 7 days, holding at most 2', () => {
    const days = Array.from({ length: 21 }, (_, i) => new Date(Date.UTC(2026, 11, 7 + i)).toISOString().slice(0, 10))
    expect(met(days.slice(0, 6)).freezes).toBe(0)
    expect(met(days.slice(0, 7)).freezes).toBe(1)
    expect(met(days).freezes).toBe(2)
  })
  it('a missed day uses a freeze and keeps the streak', () => {
    const g = { ...met(['2026-12-07', '2026-12-08']), freezes: 1 }
    const s = settle(g, '2026-12-10') // missed the 9th
    expect(s).toMatchObject({ streak: 2, freezes: 0, freezesUsed: 1, coveredDay: '2026-12-09' })
    expect(meetGoal(s, '2026-12-10').streak).toBe(3)
  })
  it('a missed day without a freeze resets the streak', () => {
    const g = met(['2026-12-07', '2026-12-08'])
    expect(settle(g, '2026-12-10').streak).toBe(0)
    expect(meetGoal(g, '2026-12-10').streak).toBe(1)
  })
  it('two missed days with one freeze resets', () => {
    const g = { ...met(['2026-12-07']), freezes: 1 }
    expect(settle(g, '2026-12-10')).toMatchObject({ streak: 0, freezes: 1 })
  })
  it('settling on the same or next day changes nothing', () => {
    const g = met(['2026-12-07'])
    expect(settle(g, '2026-12-07')).toBe(g)
    expect(settle(g, '2026-12-08')).toBe(g)
  })
  it('counts days across a DST change', () => {
    expect(daysBetween('2027-03-13', '2027-03-15')).toBe(2)
  })
})

describe('badges', () => {
  it('awards each badge once', () => {
    const g = recordSession(newGame(), { kind: 'quick', reviewed: 10, correct: 10, bestCombo: 10 }, new Date(2026, 11, 7, 12))
    const [g2, fresh] = award(g, { reviews: 10, lessons: 0 }, '2026-12-07')
    expect(fresh.map((b) => b.id).sort()).toEqual(['first-rep', 'perfect-ten'])
    expect(award(g2, { reviews: 10, lessons: 0 }, '2026-12-08')[1]).toEqual([])
  })
  it('a missed card spoils Perfect Ten', () => {
    const g = recordSession(newGame(), { kind: 'break', reviewed: 12, correct: 11, bestCombo: 9 }, new Date(2026, 11, 7, 12))
    expect(g.perfect).toBe(0)
  })
  it('Card Smith at 25 created cards', () => {
    const t = { reviews: 0, lessons: 0 }
    expect(award({ ...newGame(), created: 24 }, t, 'd')[1]).toEqual([])
    expect(award({ ...newGame(), created: 25 }, t, 'd')[1].map((b) => b.id)).toEqual(['card-smith'])
  })
})

describe('focused time', () => {
  it('pays 2 XP a minute, capped at 240 a day', () => {
    expect(focusXp(0, 30)).toBe(60)
    expect(focusXp(100, 30)).toBe(40) // 200 -> 240
    expect(focusXp(120, 30)).toBe(0)
  })
  it('weeks start on Monday', () => {
    expect(weekOf('2026-12-13')).toBe('2026-12-07') // Sunday
    expect(weekOf('2026-12-07')).toBe('2026-12-07') // Monday
    expect(weekOf('2026-12-09')).toBe('2026-12-07')
  })
  it('Night Owl at 10 late sessions', () => {
    expect(award({ ...newGame(), nightOwl: 10 }, { reviews: 0, lessons: 0 }, 'd')[1].map((b) => b.id)).toEqual(['night-owl'])
  })
})

describe('minimum-week mode', () => {
  it('halves the card goal for 7 days, then ends', () => {
    const g = startMinWeek(newGame(), '2026-12-07')
    expect(goalCards(g, '2026-12-07')).toBe(5)
    expect(goalCards(g, '2026-12-13')).toBe(5)
    expect(minWeekOn(g, '2026-12-14')).toBe(false)
    expect(goalCards(g, '2026-12-14')).toBe(10)
    expect(goalMet(5, 0, goalCards(g, '2026-12-08'))).toBe(true)
  })
})

describe('boss quiz', () => {
  const cards = Array.from({ length: 60 }, (_, i): Card =>
    ({ id: `c${i}`, phase: 'warm-up', topic: 't', type: 'type-answer', front: 'q', back: 'a', answer: 'a', difficulty: ((i % 3) + 1) as 1 | 2 | 3 }))
  it('unlocks at 70% of cards seen', () => {
    expect(bossUnlocked(69, 100)).toBe(false)
    expect(bossUnlocked(70, 100)).toBe(true)
    expect(bossUnlocked(0, 0)).toBe(false)
  })
  it('passes at 80%', () => {
    expect(bossPassed(15, 20)).toBe(false)
    expect(bossPassed(16, 20)).toBe(true)
  })
  it('draws 20 distinct cards, weighted toward harder ones', () => {
    let seed = 1
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const counts = [0, 0, 0, 0]
    for (let k = 0; k < 200; k++) {
      const q = bossCards(cards, rand)
      expect(new Set(q.map((c) => c.id)).size).toBe(20)
      for (const c of q) counts[c.difficulty]++
    }
    expect(counts[3]).toBeGreaterThan(counts[2])
    expect(counts[2]).toBeGreaterThan(counts[1])
  })
  it('leaves out self-rated basic cards', () => {
    const mixed = cards.map((c, k) => ({ ...c, type: k % 2 ? 'basic' : 'cloze' }) as typeof c)
    expect(bossCards(mixed).every((c) => c.type !== 'basic')).toBe(true)
  })
  it('Gatekeeper and Shipped It per phase', () => {
    const g = { ...newGame(), gates: { 'phase-1': { bossPassed: '2027-03-01', shipped: '2027-03-02' } } }
    expect(award(g, { reviews: 0, lessons: 0 }, 'd')[1].map((b) => b.id).sort()).toEqual(['gatekeeper-phase-1', 'shipped-phase-1'])
  })
})
