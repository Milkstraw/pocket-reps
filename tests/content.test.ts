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

// The original starter topics carry the deeper set; topics moved into the first two phases later keep the lighter one.
const STARTER = ['learning-habits', 'fde-role', 'adoption', 'made-to-stick', 'shell', 'git', 'python', 'pytest', 'sql', 'debugging']
const slugs = [...new Set(manifest.phases.flatMap((p) => p.topics.map((t) => t.slug)))]

describe('starter content amounts (spec 4.5)', () => {
  it.each(STARTER)('%s has 30+ cards and 2+ lessons', (slug) => {
    expect(contentCards.filter((c) => c.topic === slug).length).toBeGreaterThanOrEqual(30)
    expect(contentLessons.filter((l) => l.topic === slug).length).toBeGreaterThanOrEqual(2)
  })
})

describe('content amounts for every other topic (spec 4.5)', () => {
  it.each(slugs.filter((s) => !STARTER.includes(s)))('%s has 15+ cards and 1+ lesson', (slug) => {
    expect(contentCards.filter((c) => c.topic === slug).length).toBeGreaterThanOrEqual(15)
    expect(contentLessons.filter((l) => l.topic === slug).length).toBeGreaterThanOrEqual(1)
  })
})

describe('phases', () => {
  it.each(manifest.phases.map((p) => [p.id]))('%s has core (non-optional) cards for its boss quiz', (id) => {
    const core = manifest.phases.find((p) => p.id === id)!.topics.filter((t) => !t.optional).map((t) => t.slug)
    expect(contentCards.filter((c) => c.phase === id && core.includes(c.topic)).length).toBeGreaterThanOrEqual(20)
  })
})

describe('cards fit one phone screen', () => {
  const size = (c: (typeof contentCards)[number]) => [c.front, c.back, ...(c.choices ?? [])].join('\n')
  const codeLines = (s: string) => (s.match(/```[\s\S]*?```/g) ?? []).reduce((n, b) => n + b.split('\n').length - 2, 0)
  it('every card is at most 460 characters and 9 lines of code; longer material goes in a lesson', () => {
    expect(contentCards.filter((c) => size(c).length > 460 || codeLines(size(c)) > 9).map((c) => c.id)).toEqual([])
  })
})
