import { db, getMeta, setMeta } from '../db/db'
import { contentCards, contentHash, contentLessons } from './loader'

/** Loads repo content into IndexedDB when it changed. Never touches user cards, states or reviews. */
export async function syncContent() {
  if ((await getMeta('contentHash', '')) === contentHash) return
  const keep = new Set(contentCards.map((c) => c.id))
  await db.transaction('rw', db.cards, db.lessons, db.meta, async () => {
    const stale = await db.cards.filter((c) => !c.userCreated && !keep.has(c.id)).primaryKeys()
    await db.cards.bulkDelete(stale)
    await db.cards.bulkPut(contentCards)
    await db.lessons.clear()
    await db.lessons.bulkPut(contentLessons)
    await setMeta('contentHash', contentHash)
  })
}
