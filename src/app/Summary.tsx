import { Confetti, Earned } from '../components/Game'
import { goalDoneToday, store, todayGoalCards } from '../db/store'
import { levelFor } from '../game/game'
import { rules } from '../game/rules'
import type { SessionResult } from './Session'

export function Summary({ r, onDone }: { r: SessionResult; onDone: () => void }) {
  const acc = r.reviewed ? Math.round((r.correct / r.reviewed) * 100) : 0
  const before = levelFor(r.xpBefore), after = levelFor(store.game.xp)
  const goal = goalDoneToday()
  const toGoal = Math.max(0, todayGoalCards() - store.reviewsToday)
  const levelUp = after.level > before.level
  return (
    <div className="screen center summary">
      <div className="label">Session done</div>
      <div className="hero-block"><div className="hero-number">+{r.xp}</div><div className="label">XP earned</div></div>
      {levelUp && <Confetti />}
      {levelUp && (
        <div className="block levelup"><div className="label">Level up</div><div className="stat-num">Level {after.level}</div>{after.rank !== before.rank && <div className="label">New rank: {after.rank}</div>}</div>
      )}
      <div className="stats">
        <div className="block stat"><div className="stat-num">{r.reviewed}</div><div className="label">Cards</div></div>
        <div className="block stat"><div className="stat-num">{acc}%</div><div className="label">Accuracy</div></div>
        <div className="block stat"><div className="stat-num">{r.bestCombo}</div><div className="label">Best combo</div></div>
        <div className="block stat">
          <div className="stat-num">{store.game.streak}</div>
          <div className="label">Day streak</div>
          <div className="stat-sub">{goal ? 'Goal met today' : `${toGoal} more for today's goal`}</div>
        </div>
      </div>
      {!!r.badges?.length && (
        <section className="badges" aria-label="Badges earned">
          <div className="label">{r.badges.length === 1 ? 'Badge earned' : 'Badges earned'}</div>
          <Earned badges={r.badges} quiet={levelUp} />
        </section>
      )}
      {r.lessonTitle && <p className="lead">Read: {r.lessonTitle}</p>}
      <footer className="actions"><button className="btn ink wide" onClick={onDone} autoFocus>Done</button></footer>
    </div>
  )
}
