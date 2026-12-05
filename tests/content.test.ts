import { describe, expect, it } from 'vitest'
import { contentCards, contentLessons, manifest } from '../src/content/loader'
import { validateCard, validateLesson } from '../src/content/schema'

describe('content', () => {
  it('every card validates', () => {
    expect(contentCards.flatMap((c) => validateCard(c, manifest))).toEqual([])
  })
  it('every lesson validates', () => {
    expect(contentLessons.flatMap((l) => validateLesson(l, manifest))).toEqual([])
  })
  it('ids are unique', () => {
    const ids = [...contentCards.map((c) => c.id), ...contentLessons.map((l) => l.id)]
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })
  it('every relatedCards id exists and is in the same topic', () => {
    const byId = new Map(contentCards.map((c) => [c.id, c]))
    const bad = contentLessons.flatMap((l) => (l.relatedCards ?? []).filter((id) => byId.get(id)?.topic !== l.topic).map((id) => `${l.id} -> ${id}`))
    expect(bad).toEqual([])
  })
  it('each topic with cards uses at least 3 of the 4 card types', () => {
    const types = new Map<string, Set<string>>()
    for (const c of contentCards) types.set(c.topic, (types.get(c.topic) ?? new Set()).add(c.type))
    expect([...types].filter(([, t]) => t.size < 3).map(([k]) => k)).toEqual([])
  })
})

describe('starter content amounts (spec 4.5)', () => {
  const starter = manifest.phases.filter((p) => p.id === 'warm-up' || p.id === 'phase-1')
  it.each(starter.flatMap((p) => p.topics.map((t) => [p.id, t.slug])))('%s/%s has 30+ cards and 2+ lessons', (_, slug) => {
    expect(contentCards.filter((c) => c.topic === slug).length).toBeGreaterThanOrEqual(30)
    expect(contentLessons.filter((l) => l.topic === slug).length).toBeGreaterThanOrEqual(2)
  })
})

describe('starter content amounts, phases 2-5 (spec 4.5)', () => {
  const later = manifest.phases.filter((p) => !['warm-up', 'phase-1'].includes(p.id))
  it.each(later.flatMap((p) => p.topics.map((t) => [p.id, t.slug])))('%s/%s has 15+ cards and 1+ lesson', (_, slug) => {
    expect(contentCards.filter((c) => c.topic === slug).length).toBeGreaterThanOrEqual(15)
    expect(contentLessons.filter((l) => l.topic === slug).length).toBeGreaterThanOrEqual(1)
  })
})
