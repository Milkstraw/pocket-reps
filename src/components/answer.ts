import { CLOZE } from '../content/schema'

// Trailing semicolons are ignored so `SELECT ...;` matches `SELECT ...`.
export const normalize = (s: string) => s.trim().replace(/;+$/, '').trim().replace(/\s+/g, ' ').toLowerCase()
export const matches = (typed: string, answer: string) => normalize(typed) === normalize(answer)

/** Hidden: blanks. Revealed: the answer, marked. Wrap whole code spans in a cloze, not parts of one. */
export const renderCloze = (text: string, revealed: boolean) =>
  text.replace(new RegExp(CLOZE.source, 'g'), (_, ans: string, hint?: string) =>
    revealed ? `<mark>${ans}</mark>` : `<span class="blank">[${hint ?? '…'}]</span>`)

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
