import { describe, expect, it } from 'vitest'
import { clozeAnswers, matches, renderCloze } from '../src/components/answer'

describe('typed answers', () => {
  it('ignores case, spacing, a trailing semicolon and markdown around the answer', () => {
    expect(matches('  Git   Push ', '`git push`')).toBe(true)
    expect(matches('SELECT 1', 'select 1;')).toBe(true)
    expect(matches('git pull', '`git push`')).toBe(false)
  })
  it('reads cloze blanks in order and numbers them when there are several', () => {
    const t = 'Use {{c1::`git add`}} then {{c2::commit::verb}}.'
    expect(clozeAnswers(t)).toEqual(['`git add`', 'commit'])
    expect(renderCloze(t, false)).toBe('Use <span class="blank">[1: …]</span> then <span class="blank">[2: verb]</span>.')
    expect(clozeAnswers('only {{c1::one}}')).toEqual(['one'])
    expect(renderCloze('only {{c1::one}}', false)).toBe('only <span class="blank">[…]</span>')
  })
})
