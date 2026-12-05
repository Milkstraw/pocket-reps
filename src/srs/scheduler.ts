// The only module that imports ts-fsrs. Swap the algorithm here.
import { fsrs, createEmptyCard, generatorParameters, Rating, State, type Card as FsrsCard } from 'ts-fsrs'

export type Grade = 'again' | 'hard' | 'good' | 'easy'
export type SrsState = FsrsCard & { cardId: string }

const f = fsrs(generatorParameters({ enable_fuzz: true }))
const R = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const

export const newState = (cardId: string, now = new Date()): SrsState => ({ ...createEmptyCard(now), cardId })

export function review(s: SrsState, grade: Grade, now = new Date()): SrsState {
  return { ...f.next(s, now, R[grade]).card, cardId: s.cardId }
}

export const isNew = (s?: SrsState) => !s || s.state === State.New
export const isDue = (s: SrsState, now = new Date()) => !isNew(s) && s.due <= now
/** Mastered = stability above 21 days (spec section 8, Library). */
export const isMastered = (s?: SrsState) => !!s && s.stability > 21
