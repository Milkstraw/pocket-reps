import { describe, expect, it } from 'vitest'
import { describe as summarize, parseBackup, toJson, type Backup } from '../src/db/backup'
import { newGame } from '../src/game/game'
import { newState, review } from '../src/srs/scheduler'

const at = new Date('2026-12-05T14:30:00.000Z')
const backup: Backup = {
  format: 'pocket-reps-backup', version: 1, exportedAt: at.toISOString(),
  cards: [{ id: 'user-1', phase: 'phase-1', topic: 'git', type: 'basic', front: '2026-12-05T14:30:00.000Z', back: 'b', difficulty: 2, userCreated: true }],
  states: [review(newState('wu-001', at), 'good', at), newState('wu-002', at)],
  reviews: [{ id: 1, cardId: 'wu-001', rating: 'good', reviewedAt: at, elapsedMs: 4200, wasNew: true }],
  reads: [{ lessonId: 'wu-lesson', readAt: at }],
  focus: [{ id: 3, at, minutes: 30, note: 'SQL joins' }],
  checkins: [{ week: '2026-11-30', at, hours: 4, built: 'calc', nights: 'Tue Thu' }],
  meta: [{ key: 'game', value: { ...newGame(), xp: 120, streak: 3, badges: { 'first-rep': '2026-12-05' } } }, { key: 'pinned', value: ['wu-003'] }, { key: 'lastBackup', value: null }],
}

describe('backup', () => {
  it('export then import round-trips to identical data', () => {
    expect(parseBackup(toJson(backup))).toEqual(backup)
  })
  it('rejects files that are not backups', () => {
    expect(() => parseBackup('{"format":"pocket-reps-book"}')).toThrow(/isn't a Pocket Reps backup/)
    expect(() => parseBackup('not json')).toThrow(/valid JSON/)
    expect(() => parseBackup(JSON.stringify({ ...backup, reviews: undefined }))).toThrow(/reviews is missing/)
  })
  it('summarizes a backup for the preview', () => {
    expect(summarize(backup)).toMatchObject({ xp: 120, streak: 3, badges: 1, cards: 1, reviews: 1, reads: 1, focus: 1, checkins: 1 })
  })
})
