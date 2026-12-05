// Reads a PDF's text layer into positioned lines. Loaded only when a book is imported (pdf.js is large).
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { TextItem } from 'pdfjs-dist/types/src/display/api'
import { groupLines, type Line } from './clean'

GlobalWorkerOptions.workerSrc = worker

export async function pdfLines(data: ArrayBuffer, onPage?: (done: number, total: number) => void): Promise<Line[][]> {
  const task = getDocument({ data })
  const doc = await task.promise
  const pages: Line[][] = []
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p)
    const items = (await page.getTextContent()).items.filter((i): i is TextItem => 'str' in i && !!i.str)
    pages.push(groupLines(items))
    page.cleanup()
    onPage?.(p, doc.numPages)
  }
  await task.destroy()
  return pages
}
