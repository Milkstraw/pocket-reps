import { useRef, useState } from 'react'
import { CardView } from '../components/CardView'
import { LessonView } from '../components/LessonView'
import { answer, markRead, startSession, store } from '../db/store'
import type { SessionKind } from '../srs/queue'
import type { Grade } from '../srs/scheduler'
import type { Badge } from '../game/game'
import { haptic, sound } from '../feel'

export type SessionResult = {
  kind: SessionKind; reviewed: number; correct: number; bestCombo: number; xp: number; xpBefore: number
  lessonTitle?: string; empty?: boolean; badges?: Badge[]
}

export function Session({ kind, onDone }: { kind: SessionKind; onDone: (r: SessionResult) => void }) {
  const [{ queue, lesson }] = useState(() => startSession(kind))
  const [q, setQ] = useState(queue)
  const [i, setI] = useState(0)
  const [inLesson, setInLesson] = useState(!!lesson)
  const [xpBefore] = useState(() => store.game.xp)
  const [s, setS] = useState({ reviewed: 0, correct: 0, combo: 0, bestCombo: 0, xp: 0 })
  const shownAt = useRef(Date.now())
  const result = (x = s): SessionResult => ({ kind, reviewed: x.reviewed, correct: x.correct, bestCombo: x.bestCombo, xp: x.xp, xpBefore,
    lessonTitle: lesson && store.reads.has(lesson.id) ? lesson.title : undefined })

  if (!q.length && !lesson) return <Empty kind={kind} onDone={() => onDone({ ...result(), empty: true })} />

  if (inLesson && lesson) {
    const finish = () => {
      const next = { ...s, xp: s.xp + markRead(lesson.id) }
      setS(next)
      shownAt.current = Date.now()
      q.length ? setInLesson(false) : onDone(result(next))
    }
    return (
      <div className="screen session">
        <TopBar onClose={() => onDone(result())} done={0} total={q.length} combo={0} />
        <LessonView lesson={lesson} inSession={!!q.length} onFinish={finish} cta={q.length ? `Practice ${q.length} cards` : 'Done'} />
      </div>
    )
  }

  const grade = (g: Grade) => {
    const id = q[i]
    const ok = g === 'good' || g === 'easy'
    if (ok) haptic()
    sound(g === 'again' ? 'miss' : 'good')
    const combo = g === 'again' ? 0 : ok ? s.combo + 1 : s.combo
    const xp = answer(id, g, Date.now() - shownAt.current, combo)
    shownAt.current = Date.now()
    const next = { reviewed: s.reviewed + 1, correct: s.correct + (g === 'again' ? 0 : 1), combo, bestCombo: Math.max(s.bestCombo, combo), xp: s.xp + xp }
    const nq = g === 'again' ? [...q, id] : q // Again comes back later in this session
    setS(next)
    if (i + 1 >= nq.length) return onDone(result(next))
    setQ(nq)
    setI(i + 1)
  }

  return (
    <div className="screen session">
      <TopBar onClose={() => onDone(result())} done={i} total={q.length} combo={s.combo} />
      <CardView key={i} card={store.byId.get(q[i])!} onGrade={grade} />
    </div>
  )
}

function TopBar({ onClose, done, total, combo }: { onClose: () => void; done: number; total: number; combo: number }) {
  return (
    <header className="topbar">
      <button className="btn icon" onClick={onClose} aria-label="End session">×</button>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <div style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
      <div className={`combo ${combo >= 5 ? 'hot' : ''}`} key={combo} aria-label={`Combo ${combo}`}>{combo >= 2 ? `×${combo}` : ''}</div>
    </header>
  )
}

function Empty({ kind, onDone }: { kind: SessionKind; onDone: () => void }) {
  return (
    <div className="screen center">
      <div className="hero-block"><div className="hero-number">CLEAR</div><div className="label">Nothing due right now</div></div>
      <p className="lead">{kind === 'quick' ? 'Quick only reviews due cards. Break and Deep bring in new ones.' : 'You have reviewed everything due and used today’s new cards.'}</p>
      <footer className="actions"><button className="btn ink wide" onClick={onDone}>Done</button></footer>
    </div>
  )
}
