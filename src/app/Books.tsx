import { useEffect, useRef, useState } from 'react'
import { getBook, importBook, listBooks, removeBook, savePos } from '../book/books'
import type { Book } from '../db/db'
import { store } from '../db/store'
import { ScreenHead } from './Library'

const pct = (b: Book) => Math.round((b.pos / Math.max(1, b.chunks.length - 1)) * 100)
const norm = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')

/** Study lessons written for this book's current chapter, if any. */
export const lessonsFor = (b: Book, chapter: string) =>
  store.lessons.filter((l) => l.book && norm(b.title).includes(norm(l.book.title)) && norm(chapter.split(' · ')[0]) === norm(l.book.chapter))

export function Books({ onBack, onOpen }: { onBack: () => void; onOpen: (id: string) => void }) {
  const [books, setBooks] = useState<Book[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const refresh = () => listBooks().then(setBooks)
  useEffect(() => { void refresh() }, [])

  const pick = async (f?: File) => {
    if (!f) return
    setError('')
    setBusy('Opening…')
    try {
      const b = await importBook(f, (d, t) => setBusy(`Reading page ${d} of ${t}…`))
      await refresh()
      onOpen(b.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
      if (file.current) file.current.value = ''
    }
  }

  return (
    <div className="screen library">
      <ScreenHead title="Books" onBack={onBack} />
      {books?.map((b) => (
        <div key={b.id} className="book-row">
          <button className="btn row grow" onClick={() => onOpen(b.id)}>
            <span className="row-title">{b.title}</span>
            <span className="row-meta">{pct(b)}% · part {b.pos + 1} of {b.chunks.length}</span>
          </button>
          <button className="btn icon small-icon" aria-label={`Remove ${b.title}`}
            onClick={async () => { if (confirm(`Remove "${b.title}" from this phone? Your place in it is lost; cards you made stay.`)) { await removeBook(b.id); void refresh() } }}>×</button>
        </div>
      ))}
      {books && !books.length && <p className="row-meta">No books yet. Import a book file made on your computer, or a PDF that has real text (not scanned images). It stays on this phone, split into 2-minute parts.</p>}
      <input ref={file} type="file" accept="application/pdf,.pdf,application/json,.json" hidden onChange={(e) => void pick(e.target.files?.[0])} />
      <button className="btn primary wide" disabled={!!busy} onClick={() => file.current?.click()}>{busy ?? 'Import a book or PDF'}</button>
      {error && <div className="verdict miss" role="alert">{error}</div>}
    </div>
  )
}

export function Reader({ id, onBack, onLesson, onAdd }: { id: string; onBack: () => void; onLesson: (id: string) => void; onAdd: () => void }) {
  const [book, setBook] = useState<Book | null>(null)
  const [pos, setPos] = useState(0)
  useEffect(() => { void getBook(id).then((b) => { if (b) { setBook(b); setPos(b.pos) } }) }, [id])
  if (!book) return <div className="screen" />

  const chunk = book.chunks[pos]
  const last = pos >= book.chunks.length - 1
  const chapterEnds = last || book.chunks[pos + 1].chapter.split(' · ')[0] !== chunk.chapter.split(' · ')[0]
  const study = chapterEnds ? lessonsFor(book, chunk.chapter) : []
  const go = (p: number) => { setPos(p); void savePos(id, p); window.scrollTo(0, 0) }

  return (
    <div className="screen session reader">
      <header className="topbar">
        <button className="btn icon" onClick={onBack} aria-label="Back to books">←</button>
        <div className="progress" role="progressbar" aria-label={`Part ${pos + 1} of ${book.chunks.length}`} aria-valuemin={1} aria-valuemax={book.chunks.length} aria-valuenow={pos + 1}>
          <div style={{ width: `${((pos + 1) / book.chunks.length) * 100}%` }} />
        </div>
        <button className="btn small" onClick={onAdd}>+ Card</button>
      </header>
      <main className="card-area">
        <article className="block lesson">
          <div className="label">{chunk.chapter || book.title} · {pos + 1}/{book.chunks.length}</div>
          <div className="book-text">{chunk.text.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}</div>
          {!!study.length && (
            <aside className="panel stick">
              <div className="label">End of chapter</div>
              <p className="stick-note">Lock it in with the study notes and cards for this chapter.</p>
              {study.map((l) => <button key={l.id} className="btn primary wide" onClick={() => onLesson(l.id)}>{l.title}</button>)}
            </aside>
          )}
        </article>
      </main>
      <footer className="grades">
        <button className="btn grow" disabled={pos === 0} onClick={() => go(pos - 1)}>Back</button>
        <button className="btn ink grow" onClick={() => (last ? onBack() : go(pos + 1))}>{last ? 'Finish' : 'Next'}</button>
      </footer>
    </div>
  )
}
