import type { SessionResult } from './Session'

export function Summary({ r, onDone }: { r: SessionResult; onDone: () => void }) {
  const acc = r.reviewed ? Math.round((r.correct / r.reviewed) * 100) : 0
  return (
    <div className="screen center">
      <div className="label">Session done</div>
      <div className="hero-block"><div className="hero-number">{r.reviewed}</div><div className="label">{r.reviewed === 1 ? 'Card' : 'Cards'} reviewed</div></div>
      <div className="stats">
        <div className="block stat"><div className="stat-num">{acc}%</div><div className="label">Accuracy</div></div>
        <div className="block stat"><div className="stat-num">{r.bestCombo}</div><div className="label">Best combo</div></div>
      </div>
      {r.lessonTitle && <p className="lead">Read: {r.lessonTitle}</p>}
      <footer className="actions"><button className="btn ink wide" onClick={onDone} autoFocus>Done</button></footer>
    </div>
  )
}
