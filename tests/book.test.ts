import { describe, expect, it } from 'vitest'
import { fixText, splitLong, toBlocks, toChunks, type Line } from '../src/book/clean'

// Synthetic page: body text at size 10, left margin 90, right edge 400.
const L = (text: string, o: Partial<Line> = {}): Line => ({ text, x: 90, right: 400, y: 0, size: 10, ...o })
const body = 'a line of ordinary body text that is long enough to count as body text'

describe('book cleanup', () => {
  it('joins wrapped lines into paragraphs and splits on indents and short lines', () => {
    const page = [
      L(body), L('that wraps here and keeps going'), L('to a short end.', { right: 200 }),
      L('Indented new paragraph starts', { x: 105 }), L('and continues to the end.', { right: 250 }),
    ]
    const paras = toBlocks([page, page.map((l) => ({ ...l }))]).filter((b) => 'para' in b)
    expect(paras[0]).toEqual({ para: `${body} that wraps here and keeps going to a short end.` })
    expect(paras[1]).toEqual({ para: 'Indented new paragraph starts and continues to the end.' })
  })
  it('rejoins words hyphenated across lines', () => {
    const [p] = toBlocks([[L(`${body} decep-`), L('tively simple.', { right: 150 })]])
    expect(p).toEqual({ para: `${body} deceptively simple.` })
  })
  it('drops page numbers and repeating running heads, even mid-page', () => {
    const pages = [7, 8, 9].map((n) => [L(body), L(`INTRODUCTION ${n}`, { right: 180 }), L(body, { x: 105 }), L(String(n), { right: 100 })])
    const text = toBlocks(pages).map((b) => ('para' in b ? b.para : '')).join(' ')
    expect(text).not.toMatch(/INTRODUCTION|\b[789]\b/)
  })
  it('finds chapter and section headings by font size', () => {
    const blocks = toBlocks([[L('SIMPLE', { size: 24 }), L('Finding the Core', { size: 13 }), L(body), L(body), L(body)]])
    expect(blocks.slice(0, 2)).toEqual([{ heading: 'SIMPLE', level: 1 }, { heading: 'Finding the Core', level: 2 }])
  })
  it('turns replacement characters back into dashes', () => {
    expect(fixText('detail� seventy')).toBe('detail—seventy')
  })
  it('chunks by word count, new chunk at each heading, labeled chapter · section', () => {
    const para = { para: Array(100).fill('word').join(' ') }
    const chunks = toChunks([{ heading: 'SIMPLE', level: 1 }, para, para, para, para, { heading: 'Burying the Lead', level: 2 }, para], 250)
    expect(chunks.map((c) => [c.chapter, c.text.split(/\s+/).length])).toEqual([['Simple', 300], ['Simple', 100], ['Simple · Burying the Lead', 100]])
  })
  it('does not end a paragraph mid-sentence at a page break', () => {
    const p1 = [L(body), L('and the sentence carries', { right: 250 })]
    const p2 = [L('over to the next page.', { x: 105, right: 300 })]
    expect(toBlocks([p1, p2]).filter((b) => 'para' in b)).toHaveLength(1)
  })
  it('splits a long paragraph at sentence ends', () => {
    const sentence = 'This sentence has exactly seven words.'
    const parts = splitLong(Array(10).fill(sentence).join(' '), 20)
    expect(parts.length).toBe(4)
    expect(parts.every((p) => p.endsWith('.') && p.split(' ').length <= 21)).toBe(true)
  })
})
