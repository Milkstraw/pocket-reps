import { useEffect, useState } from 'react'
import { manifest } from '../content/loader'
import { db, type ReviewLog } from '../db/db'
import { gate, store } from '../db/store'
import { dayKey, dayStart } from '../game/day'
import { badges, weekOf } from '../game/game'
import { ScreenHead } from './Library'

const WEEKS = 12
const DAY = 864e5
const addDays = (key: string, n: number) => new Date(Date.parse(key) + n * DAY).toISOString().slice(0, 10)
const short = (key: string) => new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

export function Progress({ onBack }: { onBack: () => void }) {
  const [reviews, setReviews] = useState<ReviewLog[] | null>(null)
  useEffect(() => { void db.reviews.toArray().then(setReviews) }, [])
  const today = dayKey()
  const firstMonday = addDays(weekOf(today), -7 * (WEEKS - 1))

  return (
    <div className="screen library">
      <ScreenHead title="Progress" onBack={onBack} />
      {reviews && <Heatmap reviews={reviews} from={firstMonday} today={today} />}
      <WeekXp from={firstMonday} />
      {reviews && <Accuracy reviews={reviews} />}
      <Gates />
      <Badges />
    </div>
  )
}

/** Reviews per study day for the last 12 weeks: one column per week, Monday at the top. */
function Heatmap({ reviews, from, today }: { reviews: ReviewLog[]; from: string; today: string }) {
  const start = dayStart(new Date(`${from}T12:00:00`))
  const perDay = new Map<string, number>()
  for (const r of reviews) if (r.reviewedAt >= start) perDay.set(dayKey(r.reviewedAt), (perDay.get(dayKey(r.reviewedAt)) ?? 0) + 1)
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(from, i))
  const max = Math.max(1, ...perDay.values())
  const total = days.reduce((n, d) => n + (perDay.get(d) ?? 0), 0)
  const active = days.filter((d) => perDay.get(d)).length
  // Four steps of one ink, light to dark; an empty day is just the outline.
  const level = (n: number) => (n ? Math.min(4, Math.ceil((n / max) * 4)) : 0)
  return (
    <section className="block">
      <div className="label">Reviews · last 12 weeks</div>
      <div className="stat-num">{total.toLocaleString()}</div>
      <div className="row-meta">{active} active {active === 1 ? 'day' : 'days'} out of {days.filter((d) => d <= today).length}</div>
      <div className="heatmap" role="img" aria-label={`${total} reviews on ${active} days in the last 12 weeks`}>
        {days.map((d) => {
          const n = perDay.get(d) ?? 0
          return <span key={d} className={`cell l${level(n)} ${d > today ? 'future' : ''} ${d === today ? 'today' : ''}`} title={`${short(d)}: ${n} ${n === 1 ? 'review' : 'reviews'}`} />
        })}
      </div>
      <div className="heat-foot row-meta"><span>{short(from)}</span><span className="heat-key" aria-hidden="true">Less {[0, 1, 2, 3, 4].map((l) => <span key={l} className={`cell l${l}`} />)} More</span><span>Today</span></div>
    </section>
  )
}

function WeekXp({ from }: { from: string }) {
  const weeks = Array.from({ length: WEEKS }, (_, i) => addDays(from, i * 7))
  const xp = weeks.map((w) => store.game.weekXp[w] ?? 0)
  const max = Math.max(1, ...xp)
  const best = xp.indexOf(Math.max(...xp))
  return (
    <section className="block">
      <div className="label">XP per week</div>
      <div className="stat-num">{xp[WEEKS - 1].toLocaleString()} <span className="row-meta">this week</span></div>
      <div className="week-bars" role="img" aria-label={`XP per week for 12 weeks, oldest first: ${xp.join(', ')}`}>
        {xp.map((n, i) => (
          <div key={weeks[i]} className="wbar" title={`Week of ${short(weeks[i])}: ${n} XP`}>
            {(i === best || i === WEEKS - 1) && n > 0 && <span className="wbar-val">{n}</span>}
            {n > 0 && <div style={{ height: `${(n / max) * 100}%` }} />}
          </div>
        ))}
      </div>
      <div className="heat-foot row-meta"><span>{short(from)}</span><span>This week</span></div>
      {xp.every((n) => !n) && <p className="row-meta">Weekly XP is tracked from this update on.</p>}
    </section>
  )
}

function Accuracy({ reviews }: { reviews: ReviewLog[] }) {
  const byTopic = new Map<string, { ok: number; n: number }>()
  for (const r of reviews) {
    const c = store.byId.get(r.cardId)
    if (!c) continue
    const t = byTopic.get(`${c.phase}/${c.topic}`) ?? { ok: 0, n: 0 }
    t.n++
    if (r.rating !== 'again') t.ok++
    byTopic.set(`${c.phase}/${c.topic}`, t)
  }
  const rows = manifest.phases.flatMap((p) => p.topics.map((t) => ({ name: t.name, ...byTopic.get(`${p.id}/${t.slug}`) })))
    .filter((r): r is { name: string; ok: number; n: number } => !!r.n)
  return (
    <section className="block">
      <div className="label">Accuracy by topic</div>
      {rows.length ? (
        <table className="acc">
          <thead className="sr-only"><tr><th>Topic</th><th>Accuracy</th><th>Reviews</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const pct = Math.round((r.ok / r.n) * 100)
              return (
                <tr key={r.name}>
                  <th scope="row">{r.name}<div className="bar thin" aria-hidden="true"><div style={{ width: `${pct}%` }} /></div></th>
                  <td>{pct}%</td>
                  <td className="row-meta">{r.n}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : <p className="row-meta">Review some cards to see accuracy here.</p>}
    </section>
  )
}

function Gates() {
  return (
    <section className="block">
      <div className="label">Phase gates</div>
      <table className="acc gates-table">
        <thead><tr><th>Phase</th><th>Boss</th><th>Shipped</th></tr></thead>
        <tbody>
          {manifest.phases.map((p) => {
            const g = gate(p.id)
            return (
              <tr key={p.id} className={g.cleared ? 'cleared' : ''}>
                <th scope="row">{p.name}{g.cleared && <span className="chip mastered">Cleared</span>}</th>
                <td>{g.bossPassed ? `✓ ${g.bossBest}%` : g.bossBest ? `${g.bossBest}%` : '—'}</td>
                <td>{g.shipped ? '✓' : '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </section>
  )
}

function Badges() {
  const earned = badges.filter((b) => store.game.badges[b.id])
  return (
    <section>
      <div className="label section-label">Badges · {earned.length} of {badges.length}</div>
      <ul className="shelf">
        {badges.map((b) => {
          const day = store.game.badges[b.id]
          return (
            <li key={b.id} className={`shelf-badge ${day ? 'earned' : ''}`}>
              <div className="badge-icon" aria-hidden="true">{b.icon}</div>
              <div className="badge-name">{b.name}</div>
              <div className="badge-desc">{day ? `Earned ${short(day)}` : b.desc}</div>
              {!day && <span className="sr-only">Not earned yet.</span>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
