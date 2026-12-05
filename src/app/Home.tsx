import { manifest } from '../content/loader'
import { dueCount, newLeftToday, nextLesson, store } from '../db/store'
import type { SessionKind } from '../srs/queue'

export function Home({ onStart }: { onStart: (k: SessionKind) => void }) {
  const phase = manifest.phases.find((p) => p.id === store.currentPhase)!
  const phaseCards = store.cards.filter((c) => c.phase === phase.id)
  const started = phaseCards.filter((c) => store.states.has(c.id)).length
  const due = dueCount()
  const fresh = newLeftToday()
  const lesson = nextLesson()

  return (
    <div className="screen home">
      <header className="home-head">
        <div className="label">Pocket Reps</div>
      </header>

      <section className="block phase">
        <div className="label">Current phase · {phase.dates}</div>
        <h1>{phase.name}</h1>
        <div className="bar" aria-label={`${started} of ${phaseCards.length} cards started`}><div style={{ width: `${phaseCards.length ? (started / phaseCards.length) * 100 : 0}%` }} /></div>
        <div className="meta">{started} of {phaseCards.length} cards started · {due} due · {fresh} new left today</div>
      </section>

      <nav className="sessions" aria-label="Start a session">
        <button className="btn session-btn" onClick={() => onStart('quick')}>
          <span className="title">Quick</span><span className="sub">1 min · {Math.min(due, 5)} due cards</span>
        </button>
        <button className="btn session-btn primary" onClick={() => onStart('break')}>
          <span className="title">Break</span><span className="sub">5 min · up to 20 cards</span>
        </button>
        <button className="btn session-btn ink" onClick={() => onStart('deep')}>
          <span className="title">Deep</span><span className="sub">15 min · {lesson ? `Lesson: ${lesson.title}` : 'up to 50 cards'}</span>
        </button>
      </nav>
    </div>
  )
}
