import { db, type Book } from '../db/db'
import { pagesToChunks, type BookFile, type Chunk } from './clean'

/** Import a book: either a book file made by `npm run book` on a computer, or a PDF read right here on the device. */
export async function importBook(file: File, onProgress: (done: number, total: number) => void): Promise<Book> {
  const converted = /\.json$/i.test(file.name)
  const { title, chunks } = converted ? readBookFile(await file.text()) : await readPdf(file, onProgress)
  if (!chunks.length) throw new Error('No text found. This PDF may be scanned images without a text layer.')
  const book: Book = { id: `book-${Date.now().toString(36)}`, title, chunks, pos: 0, addedAt: new Date() }
  await db.books.put(book)
  return book
}

async function readPdf(file: File, onProgress: (done: number, total: number) => void) {
  const { pdfLines } = await import('./pdf') // pdf.js is large: load it only now
  return { title: file.name.replace(/\.pdf$/i, '').replace(/_+/g, ' ').trim(), chunks: pagesToChunks(await pdfLines(await file.arrayBuffer(), onProgress)) }
}

function readBookFile(text: string): { title: string; chunks: Chunk[] } {
  const f = JSON.parse(text) as BookFile
  const ok = f?.format === 'pocket-reps-book' && Array.isArray(f.chunks) && f.chunks.every((c) => typeof c.text === 'string' && typeof c.chapter === 'string')
  if (!ok) throw new Error("This file isn't a Pocket Reps book. Make one with npm run book on your computer, or import the PDF.")
  return { title: f.title, chunks: f.chunks }
}

export const listBooks = () => db.books.toArray()
export const getBook = (id: string) => db.books.get(id)
export const savePos = (id: string, pos: number) => db.books.update(id, { pos, readAt: new Date() })
export const removeBook = (id: string) => db.books.delete(id)
