import { useEffect, useState } from 'react'
import { BadgeRow } from '../components/Game'
import { CardView } from '../components/CardView'
import { manifest } from '../content/loader'
import type { PhaseId } from '../content/schema'
import type { CheckIn, FocusLog } from '../db/db'
import {
  checkIns, focusTimer, gate, logFocus, phaseSeen, recordBoss, saveCheckIn, setMinWeek, setShipped, store, todayGoalCards, weekFocus,
  type GateResult,
} from '../db/store'
import { dayKey } from '../game/day'
import { bossCards, bossRetakeAt, bossUnlocked, minWeekOn, type Badge } from '../game/game'
import { rules } from '../game/rules'
import type { Grade } from '../srs/scheduler'
import { ScreenHead } from './Library'

const hours = (logs: FocusLog[]) => logs.reduce((n, l) => n + l.minutes, 0) / 60
const fmtH = (h: number) => `${h.toFixed(1).replace(/\.0$/, '')} h`

type Cleared = (r: GateResult & { phase: PhaseId }) => void

export function Plan({ onBack, onFocus, onCheckIn, onBoss, onCleared }: {
  onBack: () => void; onFocus: () => void; onCheckIn: () => void; onBoss: (p: PhaseId) => void; onCleared: Cleared
}) {
  const [week, setWeek] = useState<FocusLog[]>([])
  const [, redraw] = useState(0)
  useEffect(() => { void weekFocus().then(setWeek) }, [])
  const h = hours(week)
  const { floorHours: floor, targetHours: target } = rules.focus
  const today = dayKey()
  const minOn = minWeekOn(store.game, today)

  return (
    <div className="screen library">
      <ScreenHead title="Plan" onBack={onBack} />

      <section className="block">
        <div className="label">This week · focused time</div>
        <div className="stat-num">{fmtH(h)}</div>
        <div className="bar week-bar" role="progressbar" aria-label={`${fmtH(h)} of ${target} hour target`} aria-valuenow={h} aria-valuemax={target}>
          <div style={{ width: `${Math.min(100, (h / target) * 100)}%` }} />
          <span className="floor-mark" style={{ left: `${(floor / target) * 100}%` }} />
        </div>
        <div className="row-meta">{h >= target ? 'Target hit.' : h >= floor ? `Floor met. ${fmtH(target - h)} to the ${target} h target.` : `${fmtH(floor - h)} to the ${floor} h floor.`}</div>
        <div className="actions inline-actions">
          <button className="btn ink grow" onClick={onFocus}>Log focused time</button>
          <button className="btn grow" onClick={onCheckIn}>Weekly check-in</button>
        </div>
      </section>

      <section>
        <div className="label section-label">Phase gates</div>
        <div className="rows">{manifest.phases.map((p) => <GateCard key={p.id} phase={p.id} onBoss={() => onBoss(p.id)} onChange={(r) => (r.cleared ? onCleared({ ...r, phase: p.id }) : redraw((n) => n + 1))} />)}</div>
      </section>

      <section className="block">
        <div className="label">Minimum-week mode</div>
        <p className="row-meta">Busy week? Drop to the minimum instead of to zero. Halves the daily card goal to {Math.ceil(rules.dailyGoal.cards * rules.minWeek.goalFactor)} for {rules.minWeek.days} days, and your streak stays safe.</p>
        <label className="toggle">
          <input type="checkbox" checked={minOn} onChange={(e) => { setMinWeek(e.target.checked); redraw((n) => n + 1) }} />
          <span>{minOn ? `On until ${store.game.minWeekUntil} · goal ${todayGoalCards()} cards` : 'Off'}</span>
        </label>
      </section>
    </div>
  )
}

function GateCard({ phase, onBoss, onChange }: { phase: PhaseId; onBoss: () => void; onChange: (r: GateResult) => void }) {
  const p = manifest.phases.find((x) => x.id === phase)!
  const g = gate(phase)
  const { seen, total } = phaseSeen(phase)
  const pct = total ? Math.round((seen / total) * 100) : 0
  const retake = bossRetakeAt(g)
  const [note, setNote] = useState(g.note ?? '')
  const [result, setResult] = useState<GateResult | null>(null)
  const current = phase === store.currentPhase
  const status = g.cleared ? 'Cleared' : current ? 'Current' : ''

  const boss = g.bossPassed ? `Passed · best ${g.bossBest}%`
    : !total ? 'No cards yet'
    : !bossUnlocked(seen, total) ? `Locked · ${pct}% of cards seen, ${rules.boss.unlockPct}% unlocks it`
    : Date.now() < retake ? `Best ${g.bossBest}% · retake after ${new Date(retake).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`
    : g.bossLastAt ? `Best ${g.bossBest}% · ready to retake` : 'Ready'
  const canBoss = !g.bossPassed && bossUnlocked(seen, total) && Date.now() >= retake

  if (!current && !g.cleared && !g.bossLastAt && !g.shipped)
    return <div className="gate gate-later"><span className="row-title">{p.name}</span><span className="row-meta">{pct}% of cards seen</span></div>

  return (
    <div className={`block gate ${g.cleared ? 'is-cleared' : ''}`}>
      <div className="section-head"><h2>{p.name}</h2>{status && <span className={`chip ${g.cleared ? 'mastered' : 'due'}`}>{status}</span>}</div>
      <div className="gate-row">
        <div><div className="label">1 · Boss quiz</div><div className="row-meta">{boss}</div></div>
        {canBoss && <button className="btn primary small" onClick={onBoss}>Start</button>}
      </div>
      <div className="gate-row column">
        <label className="toggle">
          <input type="checkbox" checked={!!g.shipped} onChange={(e) => { const r = setShipped(phase, e.target.checked, note); setResult(r); onChange(r) }} />
          <span><span className="label">2 · Real world</span><br />{p.gate}</span>
        </label>
        <label className="field">
          <span className="label">Note</span>
          <input value={note} placeholder="Link, repo, who uses it…" onChange={(e) => setNote(e.target.value)} onBlur={() => { if (note !== (g.note ?? '')) setShipped(phase, !!g.shipped, note) }} />
        </label>
      </div>
      {result?.badges.map((b) => <BadgeRow key={b.id} b={b} />)}
    </div>
  )
}

export function Focus({ onBack }: { onBack: () => void }) {
  const [started, setStarted] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [minutes, setMinutes] = useState('')
  const [note, setNote] = useState('')
  const [week, setWeek] = useState<FocusLog[]>([])
  const [saved, setSaved] = useState<{ xp: number; badges: Badge[]; minutes: number } | null>(null)
  const refresh = () => weekFocus().then(setWeek)

  useEffect(() => { void focusTimer.get().then(setStarted); void refresh() }, [])
  useEffect(() => {
    if (!started) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [started])

  const elapsed = started ? Math.max(0, now - started) : 0
  const mm = Math.floor(elapsed / 60000), ss = Math.floor(elapsed / 1000) % 60

  const save = async (m: number) => {
    if (!(m > 0)) return
    const r = await logFocus(Math.round(m), note)
    setSaved({ ...r, minutes: Math.round(m) })
    setMinutes(''); setNote('')
    void refresh()
  }
  const stop = async () => {
    const m = Math.round(elapsed / 60000)
    await focusTimer.clear()
    setStarted(null)
    await save(m)
  }

  return (
    <div className="screen library">
      <ScreenHead title="Focused time" onBack={onBack} />
      <section className="block center-block">
        <div className="hero-number timer" aria-live="off">{mm}:{String(ss).padStart(2, '0')}</div>
        {started ? <button className="btn primary wide" onClick={() => void stop()}>Stop and log {Math.round(elapsed / 60000)} min</button>
          : <button className="btn ink wide" onClick={() => { void focusTimer.start(); setStarted(Date.now()); setNow(Date.now()); setSaved(null) }}>Start timer</button>}
        <p className="row-meta">The timer keeps running if you close the app.</p>
      </section>

      <form className="block add-form" onSubmit={(e) => { e.preventDefault(); void save(Number(minutes)) }}>
        <div className="label">Or log minutes</div>
        <div className="field-pair">
          <label className="field"><span className="label">Minutes</span><input inputMode="numeric" pattern="[0-9]*" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ''))} /></label>
          <button className="btn ink" type="submit" disabled={!Number(minutes)}>Log</button>
        </div>
        <label className="field"><span className="label">What did you study? (optional)</span><input value={note} onChange={(e) => setNote(e.target.value)} /></label>
      </form>

      {saved && (
        <div className="verdict ok" role="status"><div className="label">Logged {saved.minutes} min · +{saved.xp} XP</div>
          {saved.xp === 0 && <div>Focus XP is capped at {rules.focus.xpCapPerDay} a day.</div>}</div>
      )}
      {saved?.badges.map((b) => <BadgeRow key={b.id} b={b} />)}

      <section>
        <div className="label section-label">This week · {fmtH(hours(week))} of {rules.focus.floorHours} h floor, {rules.focus.targetHours} h target</div>
        <div className="card-list">
          {week.slice().reverse().map((l) => (
            <div key={l.id} className="card-row log-row">
              <span>{l.at.toLocaleDateString([], { weekday: 'short' })} · {l.minutes} min</span>
              {l.note && <span className="row-meta">{l.note}</span>}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export function CheckInScreen({ onBack }: { onBack: () => void }) {
  const [hoursSoFar, setHours] = useState<number | null>(null)
  const [built, setBuilt] = useState('')
  const [nights, setNights] = useState('')
  const [past, setPast] = useState<CheckIn[]>([])
  const [done, setDone] = useState(false)
  useEffect(() => { void weekFocus().then((w) => setHours(hours(w))); void checkIns().then(setPast) }, [])
  const floor = rules.focus.floorHours

  return (
    <div className="screen library">
      <ScreenHead title="Weekly check-in" onBack={onBack} />
      <form className="add-form" onSubmit={async (e) => { e.preventDefault(); await saveCheckIn({ hours: hoursSoFar ?? 0, built, nights }); setDone(true); void checkIns().then(setPast) }}>
        <div className="block">
          <div className="label">1 · Focused hours this week</div>
          <div className="stat-num">{hoursSoFar === null ? '…' : fmtH(hoursSoFar)}</div>
          <div className="row-meta">{hoursSoFar !== null && (hoursSoFar >= floor ? `${floor} h floor met.` : `Under the ${floor} h floor. Two weeks in a row is the signal to rebalance.`)}</div>
        </div>
        <label className="field"><span className="label">2 · What did you build or finish this week, even if small?</span>
          <textarea rows={3} value={built} onChange={(e) => setBuilt(e.target.value)} /></label>
        <label className="field"><span className="label">3 · Which nights this week are lightest? Put study there.</span>
          <textarea rows={2} value={nights} onChange={(e) => setNights(e.target.value)} /></label>
        {done ? <div className="verdict ok" role="status"><div className="label">Saved</div>See you next Sunday.</div>
          : <button className="btn primary wide" type="submit">Save check-in</button>}
      </form>
      {!!past.length && (
        <section>
          <div className="label section-label">Past check-ins</div>
          <div className="card-list">
            {past.map((c) => (
              <details key={c.week} className="card-row">
                <summary><span>Week of {c.week}</span><span className="chip">{fmtH(c.hours)}</span></summary>
                <div className="card-row-back">{c.built && <div><span className="label">Built</span> {c.built}</div>}{c.nights && <div><span className="label">Nights</span> {c.nights}</div>}</div>
              </details>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

/** Boss quiz: 20 cards from the phase, no scheduling changes, pass at 80%. */
export function Boss({ phase, onDone }: { phase: PhaseId; onDone: (r: ReturnType<typeof recordBoss> & { phase: PhaseId }) => void }) {
  const [cards] = useState(() => bossCards(store.cards.filter((c) => c.phase === phase)))
  const [i, setI] = useState(0)
  const [right, setRight] = useState(0)
  const grade = (g: Grade) => {
    const r = right + (g === 'again' ? 0 : 1)
    if (i + 1 >= cards.length) return onDone({ ...recordBoss(phase, r, cards.length), phase })
    setRight(r)
    setI(i + 1)
  }
  return (
    <div className="screen session">
      <header className="topbar">
        <div className="label boss-label">Boss quiz</div>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={cards.length} aria-valuenow={i}><div style={{ width: `${(i / cards.length) * 100}%` }} /></div>
        <div className="combo">{i + 1}/{cards.length}</div>
      </header>
      <CardView key={i} card={cards[i]} onGrade={grade} />
    </div>
  )
}

export type BossOutcome = GateResult & { phase: PhaseId; passed?: boolean; pct?: number }

export function BossResult({ r, onDone }: { r: BossOutcome; onDone: () => void }) {
  const name = (id?: PhaseId) => manifest.phases.find((p) => p.id === id)?.name
  if (r.cleared) {
    return (
      <div className="screen center celebrate">
        <div className="label">Phase cleared</div>
        <div className="hero-block"><div className="hero-number">{name(r.cleared)}</div><div className="label">Both gates done</div></div>
        {r.next ? <p className="lead">Next up: {name(r.next)}. New cards now come from there.</p> : <p className="lead">That was the last phase. Go get the job.</p>}
        {r.badges.map((b) => <BadgeRow key={b.id} b={b} />)}
        <footer className="actions"><button className="btn ink wide" onClick={onDone} autoFocus>Done</button></footer>
      </div>
    )
  }
  return (
    <div className="screen center">
      <div className="label">Boss quiz · {name(r.phase)}</div>
      <div className="hero-block"><div className="hero-number">{r.pct}%</div><div className="label">{r.passed ? `Passed · +${r.xp} XP` : `${rules.boss.passPct}% to pass`}</div></div>
      <p className="lead">{r.passed ? (gate(r.phase).shipped ? '' : 'Now check off the real-world gate to clear the phase.') : `Review the misses and try again in ${rules.boss.retakeHours} hours.`}</p>
      {r.badges.map((b) => <BadgeRow key={b.id} b={b} />)}
      <footer className="actions"><button className="btn ink wide" onClick={onDone} autoFocus>Done</button></footer>
    </div>
  )
}
