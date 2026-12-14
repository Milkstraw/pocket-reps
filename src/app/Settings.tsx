import { useRef, useState } from 'react'
import { manifest } from '../content/loader'
import type { PhaseId } from '../content/schema'
import { describe, exportBackup, parseBackup, reset, restore, type Backup } from '../db/backup'
import { daysSinceBackup, saveSettings, setMinWeek, setPhase, store, todayGoalCards, type Settings as S } from '../db/store'
import { dayKey } from '../game/day'
import { minWeekOn } from '../game/game'
import { getPairing, getTheme, PAIRINGS, setPairing, setTheme, type Theme } from '../theme'
import { ScreenHead } from './Library'

const GOALS = [5, 10, 15, 20, 30]
const NEW_PER_DAY = [0, 5, 10, 15, 20, 30]
const n = (count: number, word: string) => `${count.toLocaleString()} ${word}${count === 1 ? '' : 's'}`
const ago = (d: number | null) => (d == null ? 'Never' : d === 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`)

export function Settings({ onBack }: { onBack: () => void }) {
  const [, redraw] = useState(0)
  const [theme, setT] = useState(getTheme)
  const [pairing, setP] = useState(getPairing)
  const phasePairing = manifest.phases.find((p) => p.id === store.currentPhase)?.pairing ?? 'caution'
  const pick = (choice: string) => { setPairing(choice, phasePairing); setP(choice) }
  const set = (patch: Partial<S>) => { saveSettings(patch); redraw((n) => n + 1) }
  const s = store.settings
  const minOn = minWeekOn(store.game, dayKey())

  return (
    <div className="screen library">
      <ScreenHead title="Settings" onBack={onBack} />

      <section className="block settings">
        <label className="field">
          <span className="label">Daily goal</span>
          <select value={s.goalCards} onChange={(e) => set({ goalCards: +e.target.value })}>
            {GOALS.map((n) => <option key={n} value={n}>{n} cards (or 1 lesson)</option>)}
          </select>
        </label>
        <label className="field">
          <span className="label">New cards per day</span>
          <select value={s.newPerDay} onChange={(e) => set({ newPerDay: +e.target.value })}>
            {NEW_PER_DAY.map((n) => <option key={n} value={n}>{n === 0 ? 'None (reviews only)' : n}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="label">Current phase</span>
          <select value={store.currentPhase} onChange={(e) => { setPhase(e.target.value as PhaseId); setPairing(getPairing(), manifest.phases.find((p) => p.id === e.target.value)?.pairing ?? 'caution'); redraw((n) => n + 1) }}>
            {manifest.phases.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <span className="row-meta">New cards come from this phase first. Clearing a phase moves it forward on its own.</span>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={minOn} onChange={(e) => { setMinWeek(e.target.checked); redraw((n) => n + 1) }} />
          <span>Minimum-week mode<span className="row-meta">{minOn ? `On until ${store.game.minWeekUntil} · goal ${todayGoalCards()} cards` : 'Halves the daily goal for 7 days'}</span></span>
        </label>
      </section>

      <section className="block settings">
        <div className="field">
          <span className="label" id="theme-label">Theme</span>
          <div className="segmented three" role="radiogroup" aria-labelledby="theme-label">
            {(['system', 'light', 'dark'] as Theme[]).map((t) => (
              <button key={t} type="button" role="radio" aria-checked={theme === t} className={`btn ${theme === t ? 'ink' : ''}`} onClick={() => { setTheme(t); setT(t) }}>
                {t === 'system' ? 'Match phone' : t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="label" id="pairing-label">Colors</span>
          <div className="swatches" role="radiogroup" aria-labelledby="pairing-label">
            {[{ id: 'phase', name: `Match phase · ${PAIRINGS.find((x) => x.id === phasePairing)?.name ?? phasePairing}` }, ...PAIRINGS].map((x) => {
              const sw = PAIRINGS.find((y) => y.id === (x.id === 'phase' ? phasePairing : x.id))
              return (
                <button key={x.id} type="button" role="radio" aria-checked={pairing === x.id} className={`btn swatch ${x.id === 'phase' ? 'swatch-phase' : ''}`} onClick={() => pick(x.id)}>
                  {sw && <span className="chips" aria-hidden="true"><i style={{ background: sw.primary }} /><i style={{ background: sw.hero }} /></span>}
                  {x.name}
                </button>
              )
            })}
          </div>
        </div>
        <label className="toggle">
          <input type="checkbox" checked={s.sound} onChange={(e) => set({ sound: e.target.checked })} />
          <span>Sounds<span className="row-meta">Short blips on answers and level-ups. Follows the phone's silent switch.</span></span>
        </label>
        <label className="toggle">
          <input type="checkbox" checked={s.haptics} onChange={(e) => set({ haptics: e.target.checked })} />
          <span>Haptics<span className="row-meta">A light tap on reveal and on correct answers.</span></span>
        </label>
      </section>

      <Backups onChange={() => redraw((n) => n + 1)} />
    </div>
  )
}

function Backups({ onChange }: { onChange: () => void }) {
  const file = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Backup | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const days = daysSinceBackup()

  const doExport = async () => {
    try {
      if (await exportBackup()) { store.lastBackup = Date.now(); setMsg({ ok: true, text: 'Backup saved. Keep it somewhere outside this app, like Files or iCloud Drive.' }); onChange() }
    } catch (e) { setMsg({ ok: false, text: `Export failed: ${(e as Error).message}` }) }
  }
  const pick = async (f?: File) => {
    if (!f) return
    setMsg(null)
    try { setPending(parseBackup(await f.text())) } catch (e) { setMsg({ ok: false, text: (e as Error).message }) }
    if (file.current) file.current.value = ''
  }
  const replace = async (b: Backup) => {
    try { await restore(b); location.reload() } catch (e) { setMsg({ ok: false, text: `Import failed, nothing changed: ${(e as Error).message}` }) }
  }

  const d = pending && describe(pending)
  return (
    <section className="block settings">
      <div className="label">Backup</div>
      <p className="row-meta">Last backup: <strong>{store.lastBackup ? ago(days) : 'Never'}</strong>. This app keeps its data apart from Safari, so export now and then.</p>
      <div className="actions inline-actions">
        <button className="btn ink grow" onClick={() => void doExport()}>Export</button>
        <button className="btn grow" onClick={() => file.current?.click()}>Import</button>
      </div>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void pick(e.target.files?.[0])} />

      {d && (
        <div className="verdict" role="alert">
          <div className="label">Backup from {d.exportedAt.toLocaleDateString()}</div>
          <p>{d.xp.toLocaleString()} XP · {d.streak}-day streak · {n(d.badges, 'badge')} · {n(d.reviews, 'review')} · {n(d.cards, 'card')} of your own · {n(d.reads, 'lesson')} read · {n(d.focus, 'focus log')} · {n(d.checkins, 'check-in')}</p>
          <p>Importing replaces everything on this phone with this backup. Books stay.</p>
          <div className="actions inline-actions">
            <button className="btn primary grow" onClick={() => void replace(pending!)}>Replace my data</button>
            <button className="btn grow" onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>
      )}
      {msg && <div className={`verdict ${msg.ok ? 'ok' : 'miss'}`} role="status">{msg.text}</div>}

      {!confirmReset ? (
        <button className="btn wide danger" onClick={() => setConfirmReset(true)}>Reset all progress</button>
      ) : (
        <div className="verdict miss" role="alert">
          <p>Erase XP, streak, badges, reviews, your cards, focus logs and check-ins? This can't be undone. Export first if you might want them back. Books stay.</p>
          <div className="actions inline-actions">
            <button className="btn ink grow" onClick={() => void reset().then(() => location.reload())}>Erase everything</button>
            <button className="btn grow" onClick={() => setConfirmReset(false)}>Cancel</button>
          </div>
        </div>
      )}
    </section>
  )
}
