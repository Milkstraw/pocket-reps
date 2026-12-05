import { useState } from 'react'
import { BadgeRow } from '../components/Game'
import { manifest } from '../content/loader'
import { validateCard, type Card, type CardType, type PhaseId } from '../content/schema'
import { addCard } from '../db/store'
import type { Badge } from '../game/game'
import { ScreenHead } from './Library'

const TYPES: { t: CardType; label: string }[] = [
  { t: 'basic', label: 'Basic' }, { t: 'cloze', label: 'Cloze' }, { t: 'type-answer', label: 'Type' }, { t: 'multiple-choice', label: 'Choice' },
]

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)

export function AddCard({ phase: p0, topic: t0, onBack }: { phase: PhaseId; topic?: string; onBack: () => void }) {
  const [phase, setPhase] = useState(p0)
  const topics = manifest.phases.find((p) => p.id === phase)!.topics
  const [topic, setTopic] = useState(t0 ?? topics[0].slug)
  const [type, setType] = useState<CardType>('basic')
  const [front, setFront] = useState('')
  const [back, setBack] = useState('')
  const [answer, setAnswer] = useState('')
  const [wrong, setWrong] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [saved, setSaved] = useState<{ xp: number; badges: Badge[] } | null>(null)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const card: Card = {
      id: `user-${Date.now().toString(36)}`, phase, topic, type, difficulty: 2, userCreated: true,
      front: front.trim(), back: back.trim(),
      ...(type === 'type-answer' || type === 'multiple-choice' ? { answer: answer.trim() } : {}),
      ...(type === 'multiple-choice' ? { choices: [answer.trim(), ...lines(wrong)] } : {}),
    }
    const errs = validateCard(card, manifest).map((x) => x.replace(`${card.id}: `, '').replace(/^./, (ch) => ch.toUpperCase()))
    setErrors(errs)
    if (errs.length) return
    setSaved(await addCard(card))
    setFront(''); setBack(''); setAnswer(''); setWrong('')
  }

  return (
    <div className="screen library">
      <ScreenHead title="Add card" onBack={onBack} />
      <form className="add-form" onSubmit={save}>
        <div className="field-pair">
          <label className="field">
            <span className="label">Phase</span>
            <select value={phase} onChange={(e) => { const p = e.target.value as PhaseId; setPhase(p); setTopic(manifest.phases.find((x) => x.id === p)!.topics[0].slug) }}>
              {manifest.phases.map((p) => <option key={p.id} value={p.id}>{p.id === 'warm-up' ? 'Warm-up' : p.id.replace('phase-', 'Phase ')}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="label">Topic</span>
            <select value={topic} onChange={(e) => setTopic(e.target.value)}>
              {topics.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
            </select>
          </label>
        </div>

        <div className="segmented" role="radiogroup" aria-label="Card type">
          {TYPES.map(({ t, label }) => (
            <button key={t} type="button" role="radio" aria-checked={type === t} className={`btn ${type === t ? 'ink' : ''}`} onClick={() => setType(t)}>{label}</button>
          ))}
        </div>

        <label className="field">
          <span className="label">{type === 'cloze' ? 'Sentence: wrap the hidden part in {{c1::...}}' : 'Front'}</span>
          <textarea rows={3} value={front} onChange={(e) => setFront(e.target.value)} autoFocus
            placeholder={type === 'cloze' ? 'A merge commit has {{c1::two}} parents.' : 'What does git rebase do?'} />
        </label>

        {(type === 'type-answer' || type === 'multiple-choice') && (
          <label className="field">
            <span className="label">{type === 'type-answer' ? 'Exact answer' : 'Correct choice'}</span>
            <input value={answer} onChange={(e) => setAnswer(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          </label>
        )}
        {type === 'multiple-choice' && (
          <label className="field">
            <span className="label">Wrong choices, one per line (2 or 3)</span>
            <textarea rows={3} value={wrong} onChange={(e) => setWrong(e.target.value)} />
          </label>
        )}

        <label className="field">
          <span className="label">{type === 'basic' ? 'Back' : 'Why (optional)'}</span>
          <textarea rows={3} value={back} onChange={(e) => setBack(e.target.value)} />
        </label>

        {!!errors.length && <div className="verdict miss" role="alert">{errors.join('. ')}.</div>}
        {saved && !errors.length && (
          <div className="verdict ok" role="status">
            <div className="label">Saved · +{saved.xp} XP</div>
            <div>It comes first in your next Break or Deep session.</div>
          </div>
        )}
        {saved?.badges.map((b) => <BadgeRow key={b.id} b={b} />)}

        <button className="btn primary wide" type="submit">Save card</button>
      </form>
    </div>
  )
}
