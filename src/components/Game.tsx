import { useEffect } from 'react'
import { haptic, sound } from '../feel'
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

/** Daily goal: cards toward the goal, or done if a lesson was read. Ten square segments, whatever the goal size. */
export function GoalMeter({ cards, goal, done }: { cards: number; goal: number; done: boolean }) {
  const on = done ? 10 : Math.min(10, Math.floor((cards / goal) * 10))
  return (
    <div role="img" aria-label={done ? 'Daily goal met' : `${cards} of ${goal} cards toward today's goal`}>
      <div className="meter-text" aria-hidden="true">{done ? 'Done' : `${Math.min(cards, goal)} / ${goal}`}</div>
      <div className="meter" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < on ? 'on' : ''} />)}</div>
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

const BITS = ['var(--hero)', 'var(--ok)', 'var(--primary)', 'var(--surface)']
/** A small confetti burst for level-ups, badges and cleared phases. Skipped under reduced motion; never blocks taps. */
export function Confetti() {
  useEffect(() => { sound('win'); haptic() }, [])
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => {
        const angle = (i / 28) * Math.PI * 2, dist = 90 + ((i * 53) % 90)
        return <i key={i} style={{ '--x': `${Math.cos(angle) * dist}px`, '--y': `${Math.sin(angle) * dist - 40}px`, '--r': `${(i * 97) % 540}deg`, background: BITS[i % 4] } as React.CSSProperties} />
      })}
    </div>
  )
}

/** Badges just earned, with a confetti burst unless the screen already throws one. */
export function Earned({ badges, quiet }: { badges?: Badge[]; quiet?: boolean }) {
  if (!badges?.length) return null
  return <>{!quiet && <Confetti />}{badges.map((b) => <BadgeRow key={b.id} b={b} />)}</>
}
