import { useEffect, useState } from 'react'
import { manifest } from '../content/loader'
import { finishSession, store } from '../db/store'
import type { PhaseId } from '../content/schema'
import type { SessionKind } from '../srs/queue'
import { AddCard } from './AddCard'
import { LessonScreen, Library, Topic } from './Library'
import { Home } from './Home'
import { Session, type SessionResult } from './Session'
import { Summary } from './Summary'

type Screen =
  | { name: 'home' } | { name: 'session'; kind: SessionKind } | { name: 'summary'; r: SessionResult } | { name: 'library' }
  | { name: 'topic'; phase: PhaseId; topic: string } | { name: 'lesson'; id: string; back: Screen }
  | { name: 'add'; phase: PhaseId; topic?: string; back: Screen }

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const home = () => setScreen({ name: 'home' })
  const pairing = manifest.phases.find((p) => p.id === store.currentPhase)?.pairing ?? 'caution'

  useEffect(() => { document.documentElement.dataset.pairing = pairing }, [pairing])
  useEffect(() => { window.scrollTo(0, 0) }, [screen])

  if (screen.name === 'session')
    return <Session kind={screen.kind} onDone={(r) => (r.empty || !r.reviewed && !r.lessonTitle ? home() : setScreen({ name: 'summary', r: { ...r, badges: finishSession(r) } }))} />
  if (screen.name === 'summary') return <Summary r={screen.r} onDone={home} />
  if (screen.name === 'library') return <Library onBack={home} onTopic={(phase, topic) => setScreen({ name: 'topic', phase, topic })} />
  if (screen.name === 'topic') {
    const here = screen
    return <Topic phase={here.phase} topic={here.topic} onBack={() => setScreen({ name: 'library' })}
      onLesson={(id) => setScreen({ name: 'lesson', id, back: here })} onAdd={() => setScreen({ name: 'add', phase: here.phase, topic: here.topic, back: here })} />
  }
  if (screen.name === 'lesson') return <LessonScreen id={screen.id} onBack={() => setScreen(screen.back)} />
  if (screen.name === 'add') return <AddCard phase={screen.phase} topic={screen.topic} onBack={() => setScreen(screen.back)} />
  return <Home onStart={(kind) => setScreen({ name: 'session', kind })} onLibrary={() => setScreen({ name: 'library' })}
    onAdd={() => setScreen({ name: 'add', phase: store.currentPhase, back: { name: 'home' } })} />
}
