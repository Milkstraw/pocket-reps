// Turns a PDF's positioned text lines into clean paragraphs, then into short reading chunks.
// Pure functions so they can be tested without a PDF. Book text never leaves the device.

export type Line = { text: string; x: number; right: number; y: number; size: number }
export type Block = { heading: string; level: 1 | 2 } | { para: string }
export type Chunk = { chapter: string; text: string }

const mode = (xs: number[]) => {
  const n = new Map<number, number>()
  for (const x of xs) n.set(x, (n.get(x) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0
}
const round = (x: number) => Math.round(x * 2) / 2

/** Fix extraction damage inside a line: replacement chars that were dashes, doubled spaces. */
export const fixText = (s: string) => s.replace(/\s*�\s*/g, '—').replace(/\s+/g, ' ').trim()

/** Running headers, footers and page numbers: bare numbers, and short numbered lines that repeat with only the number changing
 * ("INTRODUCTION 7", "12 MADE TO STICK"). Scanned anywhere on the page, since some PDFs stack two book pages per sheet. */
const key = (l: Line) => l.text.replace(/\d+/g, '').replace(/\s+/g, ' ').trim().toLowerCase()

function furniture(pages: Line[][], body: number): Set<Line> {
  const all = pages.flat()
  const count = new Map<string, number>()
  for (const l of all) if (/\d/.test(l.text) && l.text.length < 50) count.set(key(l), (count.get(key(l)) ?? 0) + 1)
  return new Set(all.filter((l) => /^\s*([0-9]+|[ivxlc]+)\s*$/i.test(l.text) || (l.text.length < 50 && l.size < body * 1.2 && (count.get(key(l)) ?? 0) >= 3)))
}

/** Endnotes and the index aren't for reading straight through: stop at the first page in the back half whose running head says so. */
export function dropBackMatter(pages: Line[][]): Line[][] {
  const end = pages.findIndex((page, i) => i > pages.length / 2 && page.some((l) => l.text.length < 50 && /\d/.test(l.text) && /^(notes|index)$/.test(key(l))))
  return end < 0 ? pages : pages.slice(0, end)
}

export function toBlocks(pages: Line[][]): Block[] {
  const all = pages.flat()
  const body = round(mode(all.filter((l) => l.text.length > 40).map((l) => round(l.size))))
  const drop = furniture(pages, body)
  const out: Block[] = []
  let para = ''
  let prevShort = true
  const flush = () => { if (para.trim()) out.push({ para: fixText(para) }); para = '' }

  for (const page of pages) {
    const lines = page.filter((l) => !drop.has(l) && l.text.trim())
    const bodyLines = lines.filter((l) => round(l.size) <= body + 0.5)
    // Justified body text shares one left and one right edge; the most common value is the margin.
    const left = mode(bodyLines.map((l) => Math.round(l.x)))
    const right = mode(bodyLines.map((l) => Math.round(l.right)))
    for (const l of lines) {
      const text = l.text.trim()
      if (l.size >= body * 1.2 && text.length < 80) {
        flush()
        const last = out[out.length - 1]
        const level = l.size >= body * 1.8 ? 1 : 2 // chapter titles are much bigger than section titles
        if (last && 'heading' in last && last.level === level && !prevShort) last.heading = fixText(`${last.heading} ${text}`) // multi-line title
        else out.push({ heading: fixText(text), level })
        prevShort = false
        continue
      }
      const indented = l.x > left + l.size * 0.8
      // A paragraph never ends mid-sentence, which guards against page breaks that look like paragraph breaks.
      if ((prevShort || indented) && /[.!?:;"”’')\]*]$/.test(para.trimEnd())) flush()
      if (para.endsWith('-') && /^[a-z]/.test(text)) para = para.slice(0, -1) + text
      else para = para ? `${para} ${text}` : text
      prevShort = l.right < right - l.size * 1.5
    }
  }
  flush()
  return out
}

/** Group paragraphs into chunks of about `words` words, starting a new chunk at every heading. */
export function toChunks(blocks: Block[], words = 350): Chunk[] {
  const out: Chunk[] = []
  let chapter = '', section = ''
  let cur: string[] = []
  let n = 0
  const title = (s: string) => (s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s)
  const flush = () => {
    if (cur.length) out.push({ chapter: [chapter, section].filter(Boolean).map(title).join(' · '), text: cur.join('\n\n') })
    cur = []; n = 0
  }
  for (const b of blocks) {
    if ('heading' in b) {
      flush()
      if (b.level === 1) [chapter, section] = [b.heading, '']
      else section = b.heading
      continue
    }
    for (const piece of splitLong(b.para, words)) {
      cur.push(piece)
      n += piece.split(' ').length
      if (n >= words) flush()
    }
  }
  flush()
  return out
}

/** Break a paragraph longer than `words` into runs of whole sentences, so no chunk balloons. */
export function splitLong(para: string, words: number): string[] {
  if (para.split(' ').length <= words) return [para]
  const out: string[] = []
  let cur = ''
  for (const s of para.split(/(?<=[.!?]["”’)]?)\s+(?=["“‘(]?[A-Z])/)) {
    if (cur && (cur + ' ' + s).split(' ').length > words) { out.push(cur); cur = s }
    else cur = cur ? `${cur} ${s}` : s
  }
  if (cur) out.push(cur)
  return out
}

/** Drop the title page, copyright page and table of contents: everything before the first chapter that has real prose.
 * A contents page lists chapter headings with only a few words under each, so it never reaches `minWords`. */
export function dropFrontMatter(blocks: Block[], minWords = 1000): Block[] {
  const starts = blocks.flatMap((b, i) => ('heading' in b && b.level === 1 ? [i] : []))
  for (const [k, i] of starts.entries()) {
    const end = starts[k + 1] ?? blocks.length
    const words = blocks.slice(i, end).reduce((n, b) => n + ('para' in b ? b.para.split(' ').length : 0), 0)
    if (words >= minWords) return blocks.slice(i)
  }
  return blocks
}

/** A PDF text item: its string, position (transform[4], transform[5]), font scale and width. */
export type TextItem = { str: string; transform: number[]; width: number }

/** Items on the same baseline become one line, ordered left to right, with spaces where there are gaps. */
export function groupLines(items: TextItem[]): Line[] {
  const rows: TextItem[][] = []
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

/** The whole pipeline, shared by the in-app import and the desktop converter. */
export const pagesToChunks = (pages: Line[][]) => toChunks(dropFrontMatter(toBlocks(dropBackMatter(pages))))

/** A converted book file, importable in the app. */
export type BookFile = { format: 'pocket-reps-book'; version: 1; title: string; chunks: Chunk[] }
