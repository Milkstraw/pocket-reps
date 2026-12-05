import { db, type Book } from '../db/db'
import { toBlocks, toChunks } from './clean'

/** Read a PDF on this device, clean it, chunk it and save it. pdf.js loads only now, since it's large. */
export async function importBook(file: File, onProgress: (done: number, total: number) => void): Promise<Book> {
  const { pdfLines } = await import('./pdf')
  const pages = await pdfLines(await file.arrayBuffer(), onProgress)
  const chunks = toChunks(toBlocks(pages))
  if (!chunks.length) throw new Error('No text found. This PDF may be scanned images without a text layer.')
  const book: Book = {
    id: `book-${Date.now().toString(36)}`,
    title: file.name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim(),
    chunks, pos: 0, addedAt: new Date(),
  }
  await db.books.put(book)
  return book
}

export const listBooks = () => db.books.toArray()
export const getBook = (id: string) => db.books.get(id)
export const savePos = (id: string, pos: number) => db.books.update(id, { pos, readAt: new Date() })
export const removeBook = (id: string) => db.books.delete(id)
