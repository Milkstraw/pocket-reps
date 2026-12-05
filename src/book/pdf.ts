// Reads a PDF's text layer into positioned lines. Loaded only when a book is imported (pdf.js is large).
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import type { TextItem } from 'pdfjs-dist/types/src/display/api'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { Line } from './clean'

GlobalWorkerOptions.workerSrc = worker

type Item = Pick<TextItem, 'str' | 'transform' | 'width'>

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

/** Items on the same baseline become one line, ordered left to right, with spaces where there are gaps. */
export function groupLines(items: Item[]): Line[] {
  const rows: Item[][] = []
  for (const it of [...items].sort((a, b) => b.transform[5] - a.transform[5] || a.transform[4] - b.transform[4])) {
    const row = rows[rows.length - 1]
    if (row && Math.abs(row[0].transform[5] - it.transform[5]) < 2) row.push(it)
    else rows.push([it])
  }
  return rows.map((row) => {
    row.sort((a, b) => a.transform[4] - b.transform[4])
    const size = Math.max(...row.map((i) => Math.hypot(i.transform[2], i.transform[3])))
    let text = ''
    let end = -Infinity
    for (const i of row) {
      const x = i.transform[4]
      if (text && !/\s$/.test(text) && !/^\s/.test(i.str) && x - end > size * 0.15) text += ' '
      text += i.str
      end = x + i.width
    }
    return { text, x: row[0].transform[4], right: end, y: row[0].transform[5], size }
  })
}
