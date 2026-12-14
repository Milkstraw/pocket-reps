import { manifest } from '../content/loader'
import { Flame, GoalMeter, LevelBar } from '../components/Game'
import { backupDue, checkInDue, daysSinceBackup, dueCount, goalDoneToday, newLeftToday, nextLesson, store, todayGoalCards } from '../db/store'
import type { SessionKind } from '../srs/queue'

export function Home({ onStart, onLibrary, onBooks, onPlan, onCheckIn, onAdd, onProgress, onSettings }: {
  onStart: (k: SessionKind) => void; onLibrary: () => void; onBooks: () => void; onPlan: () => void; onCheckIn: () => void; onAdd: () => void
  onProgress: () => void; onSettings: () => void
}) {
  const phase = manifest.phases.find((p) => p.id === store.currentPhase)!
  const phaseCards = store.cards.filter((c) => c.phase === phase.id)
  const started = phaseCards.filter((c) => store.states.has(c.id)).length
  const due = dueCount()
  const fresh = newLeftToday()
  const lesson = nextLesson()
  const goal = goalDoneToday()

  return (
    <div className="screen home">
      <header className="home-head">
        <div className="label">Pocket Reps</div>
        <div className="head-btns">
          <button className="btn head-btn" onClick={onProgress}>Progress</button>
          <button className="btn head-btn" onClick={onSettings}>Settings</button>
        </div>
      </header>

      {checkInDue() && (
        <button className="btn primary banner" onClick={onCheckIn}>
          <span className="label">Sunday check-in</span><span className="sub">Three questions, 10 minutes. Plan the week's study nights.</span>
        </button>
      )}

      {backupDue() && (
        <button className="btn banner" onClick={onSettings}>
          <span className="label">Back up your progress</span><span className="sub">{store.lastBackup ? `Last backup ${daysSinceBackup()} days ago.` : 'No backup yet.'} Export takes a few seconds.</span>
        </button>
      )}

      <section className="block player" aria-label="Level and streak">
        <LevelBar xp={store.game.xp} />
        <div className="player-row">
          <div className="streak">
            <Flame lit={goal} />
            <div>
              <div className="stat-num">{store.game.streak}</div>
              <div className="label">Day streak{store.game.freezes ? ` · ${store.game.freezes} ${store.game.freezes === 1 ? 'freeze' : 'freezes'}` : ''}</div>
            </div>
          </div>
          <div className="goal">
            <div className="label">Daily goal</div>
            <GoalMeter cards={store.reviewsToday} goal={todayGoalCards()} done={goal} />
          </div>
        </div>
      </section>

      <section className="block phase">
        <div className="label">Current phase · {phase.dates}</div>
        <h1>{phase.name}</h1>
        <div className="bar" aria-label={`${started} of ${phaseCards.length} cards started`}><div style={{ width: `${phaseCards.length ? (started / phaseCards.length) * 100 : 0}%` }} /></div>
        <div className="meta">{started} of {phaseCards.length} cards started · {due} due · {fresh} new left today</div>
      </section>

      <nav className="tools">
        <button className="btn grow" onClick={onLibrary}>Library</button>
        <button className="btn grow" onClick={onBooks}>Books</button>
        <button className="btn grow" onClick={onPlan}>Plan</button>
        <button className="btn grow" onClick={onAdd}>+ Card</button>
      </nav>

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
