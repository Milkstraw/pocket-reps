import { useState } from 'react'
import { renderCloze } from '../components/answer'
import { LessonView } from '../components/LessonView'
import { Markdown } from '../components/Markdown'
import { manifest } from '../content/loader'
import type { Card, PhaseId } from '../content/schema'
import { cardStatus, markRead, mastery, store } from '../db/store'
import { rules } from '../game/rules'

export function ScreenHead({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="screen-head">
      <button className="btn icon" onClick={onBack} aria-label="Back">←</button>
      <div className="label">{title}</div>
    </header>
  )
}

const topicOf = (phase: PhaseId, topic: string) => {
  const p = manifest.phases.find((x) => x.id === phase)!
  return { p, t: p.topics.find((x) => x.slug === topic)! }
}

export function Library({ onBack, onTopic }: { onBack: () => void; onTopic: (phase: PhaseId, topic: string) => void }) {
  return (
    <div className="screen library">
      <ScreenHead title="Library" onBack={onBack} />
      {manifest.phases.map((p) => (
        <section key={p.id} className="lib-phase">
          <div className="label">{p.dates}{p.id === store.currentPhase ? ' · Current phase' : ''}</div>
          <h2>{p.name}</h2>
          <div className="rows">
            {p.topics.map((t) => {
              const n = store.cards.filter((c) => c.phase === p.id && c.topic === t.slug).length
              return (
                <button key={t.slug} className="btn row" onClick={() => onTopic(p.id, t.slug)}>
                  <span className="row-title">{t.name}{t.optional ? ' · Optional' : ''}</span>
                  <span className="row-meta">{n ? `${n} cards · ${mastery(p.id, t.slug)}% mastered` : 'Coming later'}</span>
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

export function Topic({ phase, topic, onBack, onLesson, onAdd }: {
  phase: PhaseId; topic: string; onBack: () => void; onLesson: (id: string) => void; onAdd: () => void
}) {
  const { p, t } = topicOf(phase, topic)
  const lessons = store.lessons.filter((l) => l.phase === phase && l.topic === topic)
  const cards = store.cards.filter((c) => c.phase === phase && c.topic === topic)
  const pct = mastery(phase, topic)
  return (
    <div className="screen library">
      <ScreenHead title={p.name} onBack={onBack} />
      <section className="block">
        <h1>{t.name}</h1>
        <div className="bar" role="progressbar" aria-label={`${pct}% mastered`} aria-valuenow={pct}><div style={{ width: `${pct}%` }} /></div>
        <div className="row-meta">{pct}% mastered · {cards.length} cards</div>
      </section>

      {!!lessons.length && (
        <section>
          <div className="label section-label">Lessons</div>
          <div className="rows">
            {lessons.map((l) => (
              <button key={l.id} className="btn row" onClick={() => onLesson(l.id)}>
                <span className="row-title">{l.title}</span>
                <span className="row-meta">{l.minutes} min{store.reads.has(l.id) ? ' · Read' : ''}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="section-head">
          <div className="label section-label">Cards</div>
          <button className="btn small" onClick={onAdd}>+ Card</button>
        </div>
        {cards.length ? <div className="card-list">{cards.map((c) => <CardRow key={c.id} c={c} />)}</div>
          : <p className="row-meta">No cards here yet. Add your own, or check back when this phase's content arrives.</p>}
      </section>
    </div>
  )
}

function CardRow({ c }: { c: Card }) {
  const status = cardStatus(c.id)
  return (
    <details className="card-row">
      <summary>
        <Markdown text={c.type === 'cloze' ? renderCloze(c.front, false) : c.front} />
        <span className={`chip ${status}`}>{c.userCreated ? 'Yours · ' : ''}{status}</span>
      </summary>
      <div className="card-row-back">
        {c.type === 'cloze' && <Markdown text={renderCloze(c.front, true)} />}
        {c.answer && <div><span className="label">Answer</span> <code>{c.answer}</code></div>}
        {c.back && <Markdown text={c.back} />}
      </div>
    </details>
  )
}

export function LessonScreen({ id, onBack }: { id: string; onBack: () => void }) {
  const lesson = store.lessons.find((l) => l.id === id)!
  const [unread] = useState(() => !store.reads.has(id))
  return (
    <div className="screen session">
      <ScreenHead title="Lesson" onBack={onBack} />
      <LessonView lesson={lesson} cta={unread ? `Finish · +${rules.xp.lesson} XP` : 'Done'} onFinish={() => { markRead(id); onBack() }} />
    </div>
  )
}
