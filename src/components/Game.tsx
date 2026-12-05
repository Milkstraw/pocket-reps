import type { Badge } from '../game/game'
import { levelFor } from '../game/game'
import { rules } from '../game/rules'

export function LevelBar({ xp }: { xp: number }) {
  const { level, rank, from, to } = levelFor(xp)
  return (
    <div className="level">
      <div className="level-head">
        <span className="label">{rank}</span>
        <span className="label">Level {level} · {xp.toLocaleString()} XP</span>
      </div>
      <div className="bar" role="progressbar" aria-label={`${to - xp} XP to level ${level + 1}`} aria-valuemin={from} aria-valuemax={to} aria-valuenow={xp}>
        <div style={{ width: `${((xp - from) / (to - from)) * 100}%` }} />
      </div>
    </div>
  )
}

export function Flame({ lit }: { lit: boolean }) {
  return (
    <svg className={`flame ${lit ? 'lit' : ''}`} viewBox="0 0 24 28" width="28" height="32" aria-hidden="true">
      <path d="M12 1 C14 7 21 10 21 18 A9 9 0 0 1 3 18 C3 13 6 11 8 7 C9 11 10 12 12 13 C12 9 11 5 12 1 Z" />
    </svg>
  )
}

/** Daily goal: cards toward the goal, or done if a lesson was read. */
export function GoalRing({ cards, done }: { cards: number; done: boolean }) {
  const goal = rules.dailyGoal.cards
  const pct = done ? 100 : Math.min(100, (cards / goal) * 100)
  return (
    <div className="ring" style={{ '--pct': `${pct}%` } as React.CSSProperties} role="img" aria-label={done ? 'Daily goal met' : `${cards} of ${goal} cards toward today's goal`}>
      <span>{done ? 'DONE' : `${Math.min(cards, goal)}/${goal}`}</span>
    </div>
  )
}

export function BadgeRow({ b }: { b: Badge }) {
  return (
    <div className="badge">
      <div className="badge-icon" aria-hidden="true">{b.icon}</div>
      <div><div className="badge-name">{b.name}</div><div className="badge-desc">{b.desc}</div></div>
    </div>
  )
}
