import type { Card, Lesson, PhaseId } from '../content/schema'
import { rules } from '../game/rules'
import { isDue, isNew, type SrsState } from './scheduler'

export type SessionKind = keyof typeof rules.session

type Input = {
  cards: Card[]
  states: Map<string, SrsState>
  now: Date
  newLeftToday: number
  phaseOrder: PhaseId[]
  currentPhase: PhaseId
  lesson?: Lesson
  pinned?: string[] // added via Make it stick or Add card: first in line for new cards
}

/** Card ids for a session: lesson cards first (deep), then due oldest-first, then new. */
export function buildQueue(kind: SessionKind, i: Input): string[] {
  const { max, newCards } = rules.session[kind]
  // A lesson's cards go first, skipping ones already learned and not yet due.
  const related = kind === 'deep' && i.lesson ? (i.lesson.relatedCards ?? []) : []
  const fresh = related.filter((id) => isNew(i.states.get(id)))
  const out = new Set<string>(related.filter((id) => fresh.includes(id) || isDue(i.states.get(id)!, i.now)).slice(0, max))

  const due = i.cards
    .map((c) => i.states.get(c.id))
    .filter((s): s is SrsState => !!s && isDue(s, i.now))
    .sort((a, b) => +a.due - +b.due)
  for (const s of due) if (out.size < max) out.add(s.cardId)

  if (newCards) {
    let left = i.newLeftToday - fresh.length
    for (const c of newCandidates(i)) {
      if (out.size >= max || left <= 0) break
      if (!out.has(c.id)) { out.add(c.id); left-- }
    }
  }
  return [...out]
}

/** Pinned unseen cards, then unseen cards from the current phase, then earlier phases; topics interleaved round-robin. */
export function newCandidates(i: Pick<Input, 'cards' | 'states' | 'phaseOrder' | 'currentPhase' | 'pinned'>): Card[] {
  const cur = i.phaseOrder.indexOf(i.currentPhase)
  const phases = [i.currentPhase, ...i.phaseOrder.slice(0, cur)]
  const byId = new Map(i.cards.map((c) => [c.id, c]))
  const out: Card[] = (i.pinned ?? []).map((id) => byId.get(id)!).filter((c) => c && isNew(i.states.get(c.id)))
  const pinned = new Set(out.map((c) => c.id))
  for (const p of phases) {
    const byTopic = new Map<string, Card[]>()
    for (const c of i.cards) if (c.phase === p && !pinned.has(c.id) && isNew(i.states.get(c.id))) byTopic.set(c.topic, [...(byTopic.get(c.topic) ?? []), c])
    const lists = [...byTopic.values()]
    for (let k = 0; lists.some((l) => k < l.length); k++) for (const l of lists) if (k < l.length) out.push(l[k])
  }
  return out
}
