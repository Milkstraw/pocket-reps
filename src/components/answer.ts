import { CLOZE } from '../content/schema'

// Trailing semicolons are ignored so `SELECT ...;` matches `SELECT ...`.
export const normalize = (s: string) => s.trim().replace(/;+$/, '').trim().replace(/\s+/g, ' ').toLowerCase()
// Markdown around an answer (`code`, **bold**) is formatting, not something to type.
const plain = (s: string) => s.replace(/`|\*\*/g, '')
export const matches = (typed: string, answer: string) => normalize(plain(typed)) === normalize(plain(answer))

/** The text of each cloze blank, in order. */
export const clozeAnswers = (text: string) => [...text.matchAll(new RegExp(CLOZE.source, 'g'))].map((m) => m[1])

/** Hidden: blanks, numbered when there's more than one. Revealed: the answer, marked. Wrap whole code spans in a cloze, not parts of one. */
export function renderCloze(text: string, revealed: boolean) {
  const many = clozeAnswers(text).length > 1
  let n = 0
  return text.replace(new RegExp(CLOZE.source, 'g'), (_, ans: string, hint?: string) =>
    revealed ? `<mark>${ans}</mark>` : `<span class="blank">[${many ? `${++n}: ` : ''}${hint ?? '…'}]</span>`)
}

/** Per-character comparison for the "show a diff when wrong" view. */
export function charDiff(typed: string, answer: string) {
  const a = typed.trim(), b = answer.trim()
  return [...a].map((ch, i) => ({ ch, ok: ch.toLowerCase() === b[i]?.toLowerCase() }))
}

export function shuffle<T>(xs: T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
