import { useState } from 'react'
import type { Lesson } from '../content/schema'
import { isPinned, pin, store } from '../db/store'
import { isNew } from '../srs/scheduler'
import { renderCloze } from './answer'
import { Markdown } from './Markdown'

/** `inSession`: the related cards come next in this Deep session, so there is nothing to add. */
export function LessonView({ lesson, onFinish, cta, inSession }: { lesson: Lesson; onFinish: () => void; cta: string; inSession?: boolean }) {
  return (
    <>
      <main className="card-area">
        <article className="block lesson">
          <div className="label">Lesson · {lesson.minutes} min</div>
          <h1>{lesson.title}</h1>
          <Markdown text={lesson.body} />
          {!!lesson.links?.length && (
            <div className="panel">
              <div className="label">Read more</div>
              <ul>{lesson.links.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.title} ↗</a></li>)}</ul>
            </div>
          )}
          <MakeItStick ids={lesson.relatedCards ?? []} inSession={inSession} />
        </article>
      </main>
      <footer className="actions"><button className="btn ink wide" onClick={onFinish}>{cta}</button></footer>
    </>
  )
}

function MakeItStick({ ids, inSession }: { ids: string[]; inSession?: boolean }) {
  const cards = ids.map((id) => store.byId.get(id)).filter((c) => !!c)
  const unseen = cards.filter((c) => isNew(store.states.get(c.id)))
  const [added, setAdded] = useState(() => unseen.length > 0 && unseen.every((c) => isPinned(c.id)))
  if (!cards.length) return null

  return (
    <aside className="panel stick">
      <div className="label">Make it stick</div>
      <ul>{cards.map((c) => <li key={c.id}><Markdown text={c.type === 'cloze' ? renderCloze(c.front, false) : c.front} /></li>)}</ul>
      {inSession ? <p className="stick-note">These come next in this session.</p>
        : !unseen.length ? <p className="stick-note">Already in your reviews.</p>
        : added ? <p className="stick-note">Added. They come first in your next Break or Deep session.</p>
        : <button className="btn primary wide" onClick={() => { pin(unseen.map((c) => c.id)); setAdded(true) }}>Add these to my deck</button>}
    </aside>
  )
}
