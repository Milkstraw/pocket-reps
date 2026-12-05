import type { Lesson } from '../content/schema'
import { Markdown } from './Markdown'

export function LessonView({ lesson, onFinish, cta }: { lesson: Lesson; onFinish: () => void; cta: string }) {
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
        </article>
      </main>
      <footer className="actions"><button className="btn ink wide" onClick={onFinish}>{cta}</button></footer>
    </>
  )
}
