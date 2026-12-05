import { useEffect, useState } from 'react'
import { manifest } from '../content/loader'
import { finishSession, store } from '../db/store'
import type { SessionKind } from '../srs/queue'
import { Home } from './Home'
import { Session, type SessionResult } from './Session'
import { Summary } from './Summary'

type Screen = { name: 'home' } | { name: 'session'; kind: SessionKind } | { name: 'summary'; r: SessionResult }

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const home = () => setScreen({ name: 'home' })
  const pairing = manifest.phases.find((p) => p.id === store.currentPhase)?.pairing ?? 'caution'

  useEffect(() => { document.documentElement.dataset.pairing = pairing }, [pairing])

  if (screen.name === 'session')
    return <Session kind={screen.kind} onDone={(r) => (r.empty || !r.reviewed && !r.lessonTitle ? home() : setScreen({ name: 'summary', r: { ...r, badges: finishSession(r) } }))} />
  if (screen.name === 'summary') return <Summary r={screen.r} onDone={home} />
  return <Home onStart={(kind) => setScreen({ name: 'session', kind })} />
}
