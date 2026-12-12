export type PhaseId = 'warm-up' | 'phase-1' | 'phase-2' | 'phase-3' | 'phase-4' | 'phase-5'
export type CardType = 'basic' | 'cloze' | 'multiple-choice' | 'type-answer'

export type Card = {
  id: string
  phase: PhaseId
  topic: string
  type: CardType
  front: string
  back: string
  choices?: string[]
  answer?: string
  difficulty: 1 | 2 | 3
  source?: { title: string; url: string }
  userCreated?: boolean
}

export type Lesson = {
  id: string
  phase: PhaseId
  topic: string
  title: string
  minutes: number
  links?: { title: string; url: string }[]
  relatedCards?: string[]
  /** A study lesson for a book chapter: the reader offers it at that chapter. `title` matches the imported file name loosely. */
  book?: { title: string; chapter: string }
  body: string
}

/** `optional`: shown and studied like any topic, but left out of the boss quiz, so it never blocks a phase. */
export type Topic = { slug: string; name: string; optional?: boolean }
/** `gate`: the real-world deliverable that, with the boss quiz, clears the phase. */
export type Phase = { id: PhaseId; name: string; dates: string; pairing: string; gate: string; topics: Topic[] }
export type Manifest = { version: number; phases: Phase[] }

const TYPES: CardType[] = ['basic', 'cloze', 'multiple-choice', 'type-answer']
export const CLOZE = /\{\{c\d+::(.*?)(?:::(.*?))?\}\}/g

/** Returns a list of problems; empty means valid. */
export function validateCard(c: Card, m: Manifest): string[] {
  const e: string[] = []
  const phase = m.phases.find((p) => p.id === c.phase)
  if (!c.id) e.push('missing id')
  if (!phase) e.push(`unknown phase ${c.phase}`)
  else if (!phase.topics.some((t) => t.slug === c.topic)) e.push(`unknown topic ${c.topic}`)
  if (!TYPES.includes(c.type)) e.push(`bad type ${c.type}`)
  if (!c.front?.trim()) e.push('empty front')
  if (c.type === 'basic' && !c.back?.trim()) e.push('empty back') // other types show the answer itself
  if (![1, 2, 3].includes(c.difficulty)) e.push('bad difficulty')
  if (c.type === 'multiple-choice') {
    if (!c.choices || c.choices.length < 3 || c.choices.length > 4) e.push('needs 3-4 choices')
    else if (!c.answer || !c.choices.includes(c.answer)) e.push('answer not in choices')
  }
  if (c.type === 'type-answer' && !c.answer?.trim()) e.push('missing answer')
  if (c.type === 'cloze' && !new RegExp(CLOZE.source).test(c.front)) e.push('cloze has no {{c1::...}}')
  return e.map((x) => `${c.id}: ${x}`)
}

export function validateLesson(l: Lesson, m: Manifest): string[] {
  const e: string[] = []
  const phase = m.phases.find((p) => p.id === l.phase)
  if (!l.id) e.push('missing id')
  if (!phase) e.push(`unknown phase ${l.phase}`)
  else if (!phase.topics.some((t) => t.slug === l.topic)) e.push(`unknown topic ${l.topic}`)
  if (!l.title) e.push('missing title')
  if (!(l.minutes >= 1)) e.push('bad minutes')
  if (!l.body?.trim()) e.push('empty body')
  return e.map((x) => `${l.id}: ${x}`)
}
