// Converts a PDF into a Pocket Reps book file the app can import (Books → Import).
// Usage: npm run book -- "path/to/book.pdf"   → writes "path/to/book.pocketbook.json" next to it.
// Prints only counts, never the book's text. Keep the output out of this repo.
import { readFile, writeFile } from 'node:fs/promises'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { groupLines, pagesToChunks, type BookFile, type Line, type TextItem } from '../src/book/clean.ts'

const path = process.argv[2]
if (!path?.toLowerCase().endsWith('.pdf')) throw new Error('Give the path to a .pdf')

const doc = await getDocument({ data: new Uint8Array(await readFile(path)) }).promise
const pages: Line[][] = []
for (let p = 1; p <= doc.numPages; p++) {
  const items = (await (await doc.getPage(p)).getTextContent()).items as TextItem[]
  pages.push(groupLines(items.filter((i) => 'str' in i && i.str)))
}
const chunks = pagesToChunks(pages)
const title = path.replace(/^.*[\/]/, '').replace(/\.pdf$/i, '').replace(/_+/g, ' ').trim()
const out = path.replace(/\.pdf$/i, '.pocketbook.json')
await writeFile(out, JSON.stringify({ format: 'pocket-reps-book', version: 1, title, chunks } satisfies BookFile))

const words = chunks.map((c) => c.text.split(/\s+/).length)
console.log(`${doc.numPages} pages → ${chunks.length} parts, ${new Set(chunks.map((c) => c.chapter.split(' · ')[0])).size} chapters, ${Math.min(...words)}–${Math.max(...words)} words each`)
console.log(`Wrote ${out}`)
