import { haptic } from '../feel'
import { useMemo, useState } from 'react'
import type { Card } from '../content/schema'
import type { Grade } from '../srs/scheduler'
import { charDiff, clozeAnswers, matches, renderCloze, shuffle } from './answer'
import { Markdown } from './Markdown'

/** `override`: offer "I was right" when a typed answer doesn't match. Off in the boss quiz, which stays objective. */
type Props = { card: Card; onGrade: (g: Grade) => void; override?: boolean }

const GRADES: { g: Grade; label: string }[] = [
  { g: 'again', label: 'Again' }, { g: 'hard', label: 'Hard' }, { g: 'good', label: 'Good' }, { g: 'easy', label: 'Easy' },
]

export function CardView({ card, onGrade, override = true }: Props) {
  const [revealed, setRevealed] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [typed, setTyped] = useState('')
  const blanks = useMemo(() => (card.type === 'cloze' ? clozeAnswers(card.front) : []), [card.id])
  const [fills, setFills] = useState<string[]>(() => blanks.map(() => ''))
  const choices = useMemo(() => shuffle(card.choices ?? []), [card.id])

  // Every type except basic is graded by the app: you produce or pick the answer, it checks.
  const auto = card.type !== 'basic'
  const typedKind = card.type === 'type-answer' || card.type === 'cloze'
  const right = card.type === 'multiple-choice' ? picked === card.answer
    : card.type === 'cloze' ? blanks.every((b, j) => matches(fills[j] ?? '', b))
    : matches(typed, card.answer ?? '')
  const front = card.type === 'cloze' ? renderCloze(card.front, revealed) : card.front

  const reveal = () => { haptic(); setRevealed(true) }
  const submitTyped = (e: React.FormEvent) => { e.preventDefault(); if (card.type === 'cloze' ? fills.some((x) => x.trim()) : typed.trim()) reveal() }

  return (
    <>
      <main className="card-area">
        <article className={`block card ${revealed ? 'is-revealed' : ''}`} onClick={!auto && !revealed ? reveal : undefined} aria-live="polite">
          <div className="label">{card.topic.replace(/-/g, ' ')}</div>
          <Markdown text={front} className="front" />

          {card.type === 'type-answer' && !revealed && (
            <form onSubmit={submitTyped} className="type-form">
              <label htmlFor="typed" className="label">Your answer</label>
              <input id="typed" autoFocus autoCapitalize="off" autoCorrect="off" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)} />
              <button className="btn ink" type="submit">Check</button>
            </form>
          )}

          {card.type === 'cloze' && !revealed && (
            <form onSubmit={submitTyped} className="type-form">
              {blanks.map((_, j) => (
                <label key={j} className="field">
                  <span className="label">{blanks.length > 1 ? `Blank ${j + 1}` : 'Fill the blank'}</span>
                  <input autoFocus={j === 0} autoCapitalize="off" autoCorrect="off" spellCheck={false} value={fills[j]}
                    onChange={(e) => setFills(fills.map((x, k) => (k === j ? e.target.value : x)))} />
                </label>
              ))}
              <button className="btn ink" type="submit">Check</button>
            </form>
          )}

          {revealed && auto && (
            <div className={`verdict ${right ? 'ok' : 'miss'}`}>
              <div className="label">{right ? 'Right' : 'Not quite'}</div>
              {card.type === 'multiple-choice' && !right && (
                <div className="diff">
                  <div><span className="label">You</span> {picked}</div>
                  <div><span className="label">Answer</span> <b>{card.answer}</b></div>
                </div>
              )}
              {card.type === 'type-answer' && !right && (
                <div className="diff">
                  <div><span className="label">You</span> <code>{charDiff(typed, card.answer!).map((d, i) => <span key={i} className={d.ok ? '' : 'bad'}>{d.ch}</span>)}</code></div>
                  <div><span className="label">Answer</span> <code>{card.answer}</code></div>
                </div>
              )}
              {card.type === 'cloze' && !right && (
                <div className="diff">
                  {blanks.map((b, j) => !matches(fills[j] ?? '', b) && (
                    <div key={j}><span className="label">{blanks.length > 1 ? `Blank ${j + 1}` : 'You'}</span> <code>{fills[j] || '—'}</code> → <code>{b.replace(/`/g, '')}</code></div>
                  ))}
                </div>
              )}
            </div>
          )}

          {revealed && card.back && <Markdown text={card.back} className="back" />}
          {revealed && card.source && <a className="source" href={card.source.url} target="_blank" rel="noreferrer">{card.source.title} ↗</a>}
          {!auto && !revealed && <div className="hint">Tap to reveal</div>}
        </article>
      </main>

      <footer className="actions">
        {card.type === 'multiple-choice' && !revealed && (
          <div className="choices">
            {choices.map((c) => (
              <button key={c} className="btn choice" onClick={() => { setPicked(c); reveal() }}><Markdown text={c} /></button>
            ))}
          </div>
        )}
        {!auto && !revealed && <button className="btn ink wide" onClick={reveal}>Show answer</button>}
        {!auto && revealed && (
          <div className="grades">
            {GRADES.map(({ g, label }) => <button key={g} className={`btn grade ${g}`} onClick={() => onGrade(g)}>{label}</button>)}
          </div>
        )}
        {auto && revealed && (
          <div className="grades">
            {right ? (
              <>
                <button className="btn grade" onClick={() => onGrade('easy')}>Too easy</button>
                <button className="btn ink grow" onClick={() => onGrade('good')}>Next</button>
              </>
            ) : (
              <>
                {override && typedKind && <button className="btn grade" onClick={() => onGrade('good')}>I was right</button>}
                <button className="btn ink grow" onClick={() => onGrade('again')}>Next</button>
              </>
            )}
          </div>
        )}
      </footer>
    </>
  )
}
