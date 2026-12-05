import { describe, expect, it } from 'vitest'
import type { Card } from '../src/content/schema'
import { dayKey, dayStart } from '../src/game/day'
import { buildQueue, newCandidates } from '../src/srs/queue'
import { isDue, isNew, newState, review, type SrsState } from '../src/srs/scheduler'
import { charDiff, matches, renderCloze } from '../src/components/answer'

const t0 = new Date('2027-01-10T12:00:00')
const later = (s: SrsState) => new Date(+s.due + 1000)

describe('scheduler', () => {
  it('Good and Easy push each next due date later than the last', () => {
    for (const g of ['good', 'easy'] as const) {
      let s = review(newState('c', t0), g, t0)
      let prevGap = +s.due - +t0
      for (let k = 0; k < 4; k++) {
        const now = later(s)
        s = review(s, g, now)
        const gap = +s.due - +now
        expect(gap).toBeGreaterThan(prevGap)
        prevGap = gap
      }
    }
  })
  it('Again on a new card comes due within minutes (re-queued in the session)', () => {
    const s = review(newState('c', t0), 'again', t0)
    expect(+s.due - +t0).toBeLessThan(15 * 60_000)
    expect(isNew(s)).toBe(false)
  })
  it('Easy schedules further out than Good from the same state', () => {
    const base = review(newState('c', t0), 'good', t0)
    const now = later(base)
    expect(+review(base, 'easy', now).due).toBeGreaterThan(+review(base, 'good', now).due)
  })
})

const card = (id: string, topic: string, phase: Card['phase'] = 'warm-up'): Card =>
  ({ id, phase, topic, type: 'basic', front: 'q', back: 'a', difficulty: 1 })

describe('session queue', () => {
  const cards = [card('a1', 'a'), card('a2', 'a'), card('a3', 'a'), card('b1', 'b'), card('b2', 'b'), card('p1', 'x', 'phase-1')]
  const base = { cards, now: t0, phaseOrder: ['warm-up', 'phase-1'] as Card['phase'][], currentPhase: 'warm-up' as const, newLeftToday: 10 }

  it('quick never adds new cards', () => {
    expect(buildQueue('quick', { ...base, states: new Map() })).toEqual([])
  })
  it('due cards come first, oldest due first, then new', () => {
    const s1 = { ...review(newState('b1', t0), 'good', t0) }
    const s2 = { ...review(newState('a2', t0), 'good', t0), due: new Date(+t0 - 5000) }
    const states = new Map([['b1', { ...s1, due: new Date(+t0 - 1000) }], ['a2', s2]])
    const q = buildQueue('break', { ...base, states })
    expect(q.slice(0, 2)).toEqual(['a2', 'b1'])
    expect(q).not.toContain('p1') // later phases don't feed new cards
  })
  it('respects the daily new-card budget', () => {
    expect(buildQueue('break', { ...base, states: new Map(), newLeftToday: 2 })).toHaveLength(2)
  })
  it('new cards interleave topics', () => {
    expect(newCandidates({ ...base, states: new Map() }).map((c) => c.id)).toEqual(['a1', 'b1', 'a2', 'b2', 'a3'])
  })
  it('deep puts a lesson’s related cards first', () => {
    const lesson = { id: 'l', phase: 'warm-up' as const, topic: 'b', title: 't', minutes: 3, body: 'x', relatedCards: ['b2'] }
    expect(buildQueue('deep', { ...base, states: new Map(), lesson })[0]).toBe('b2')
  })
  it('pinned cards come first among new cards, from any phase, once each', () => {
    const ids = newCandidates({ ...base, states: new Map(), pinned: ['p1', 'b2'] }).map((c) => c.id)
    expect(ids).toEqual(['p1', 'b2', 'a1', 'b1', 'a2', 'a3'])
  })
  it('a pinned card already seen is skipped', () => {
    const states = new Map([['b2', review(newState('b2', t0), 'good', t0)]])
    expect(newCandidates({ ...base, states, pinned: ['b2'] })[0].id).toBe('a1')
  })
  it('a not-yet-due card is excluded', () => {
    const s = review(newState('a1', t0), 'good', t0)
    expect(isDue(s, t0)).toBe(false)
    expect(buildQueue('quick', { ...base, states: new Map([['a1', s]]) })).toEqual([])
  })
})

describe('3 a.m. day boundary', () => {
  it('2:59 a.m. belongs to the previous day, 3:00 a.m. to the new one', () => {
    expect(dayKey(new Date('2027-01-10T02:59:00'))).toBe('2027-01-09')
    expect(dayKey(new Date('2027-01-10T03:00:00'))).toBe('2027-01-10')
    expect(dayStart(new Date('2027-01-10T23:00:00')).getHours()).toBe(3)
  })
})

describe('answers', () => {
  it('type-answer ignores case, extra whitespace and a trailing semicolon', () => {
    expect(matches('  select  COUNT(*) from draws; ', 'SELECT COUNT(*) FROM draws')).toBe(true)
    expect(matches('git push', 'git pull')).toBe(false)
  })
  it('diff flags mismatched characters', () => {
    expect(charDiff('git pash', 'git push').filter((d) => !d.ok).map((d) => d.ch)).toEqual(['a'])
  })
  it('cloze hides and reveals', () => {
    expect(renderCloze('a {{c1::zzz}} c', false)).not.toContain('zzz')
    expect(renderCloze('a {{c1::b}} c', true)).toContain('<mark>b</mark>')
  })
})
