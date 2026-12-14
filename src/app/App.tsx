import { useEffect, useState } from 'react'
import { manifest } from '../content/loader'
import { finishSession, store } from '../db/store'
import type { PhaseId } from '../content/schema'
import type { SessionKind } from '../srs/queue'
import { AddCard } from './AddCard'
import { Books, Reader } from './Books'
import { Boss, BossResult, CheckInScreen, Focus, Plan, type BossOutcome } from './Plan'
import { LessonScreen, Library, Topic } from './Library'
import { Home } from './Home'
import { Progress } from './Progress'
import { Settings } from './Settings'
import { Session, type SessionResult } from './Session'
import { Summary } from './Summary'
import { pairingFor } from '../theme'

type Screen =
  | { name: 'home' } | { name: 'session'; kind: SessionKind } | { name: 'summary'; r: SessionResult } | { name: 'library' }
  | { name: 'topic'; phase: PhaseId; topic: string } | { name: 'lesson'; id: string; back: Screen }
  | { name: 'add'; phase: PhaseId; topic?: string; back: Screen } | { name: 'books' } | { name: 'reader'; id: string }
  | { name: 'plan' } | { name: 'focus' } | { name: 'checkin' } | { name: 'boss'; phase: PhaseId } | { name: 'bossResult'; r: BossOutcome }
  | { name: 'progress' } | { name: 'settings' }

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const home = () => setScreen({ name: 'home' })
  const pairing = pairingFor(manifest.phases.find((p) => p.id === store.currentPhase)?.pairing ?? 'caution')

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
  const plan = () => setScreen({ name: 'plan' })
  if (screen.name === 'plan')
    return <Plan onBack={home} onFocus={() => setScreen({ name: 'focus' })} onCheckIn={() => setScreen({ name: 'checkin' })}
      onBoss={(phase) => setScreen({ name: 'boss', phase })} onCleared={(r) => setScreen({ name: 'bossResult', r })} />
  if (screen.name === 'focus') return <Focus onBack={plan} />
  if (screen.name === 'checkin') return <CheckInScreen onBack={home} />
  if (screen.name === 'boss') return <Boss phase={screen.phase} onDone={(r) => setScreen({ name: 'bossResult', r })} />
  if (screen.name === 'bossResult') return <BossResult r={screen.r} onDone={plan} />
  if (screen.name === 'books') return <Books onBack={home} onOpen={(id) => setScreen({ name: 'reader', id })} />
  if (screen.name === 'reader') {
    const here = screen
    // ponytail: book cards default to the Made to Stick topic while it's the only book with study material
    const stick = manifest.phases[0].topics.some((t) => t.slug === 'made-to-stick')
    return <Reader id={here.id} onBack={() => setScreen({ name: 'books' })} onLesson={(id) => setScreen({ name: 'lesson', id, back: here })}
      onAdd={() => setScreen({ name: 'add', phase: stick ? 'warm-up' : store.currentPhase, topic: stick ? 'made-to-stick' : undefined, back: here })} />
  }
  if (screen.name === 'progress') return <Progress onBack={home} />
  if (screen.name === 'settings') return <Settings onBack={home} />
  if (screen.name === 'add') return <AddCard phase={screen.phase} topic={screen.topic} onBack={() => setScreen(screen.back)} />
  return <Home onStart={(kind) => setScreen({ name: 'session', kind })} onLibrary={() => setScreen({ name: 'library' })} onBooks={() => setScreen({ name: 'books' })} onPlan={plan} onCheckIn={() => setScreen({ name: 'checkin' })}
    onProgress={() => setScreen({ name: 'progress' })} onSettings={() => setScreen({ name: 'settings' })}
    onAdd={() => setScreen({ name: 'add', phase: store.currentPhase, back: { name: 'home' } })} />
}
