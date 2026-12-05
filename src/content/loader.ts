import { parse } from 'yaml'
import manifestJson from '../../content/manifest.json'
import type { Card, Lesson, Manifest } from './schema'

export const manifest = manifestJson as Manifest

const cardFiles = import.meta.glob('/content/phases/*/cards/*.json', { eager: true, import: 'default' })
const lessonFiles = import.meta.glob('/content/phases/*/lessons/*.md', { eager: true, query: '?raw', import: 'default' })

export function parseLesson(raw: string): Lesson {
  const m = raw.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!m) throw new Error('lesson missing frontmatter')
  return { ...parse(m[1]), body: m[2].trim() }
}

export const contentCards: Card[] = Object.values(cardFiles).flat() as Card[]
export const contentLessons: Lesson[] = Object.values(lessonFiles).map((raw) => parseLesson(raw as string))

/** Cheap hash of all content so any edit triggers a re-sync without bumping a version by hand. */
export const contentHash = (() => {
  const s = JSON.stringify([manifest.version, contentCards, contentLessons])
  let h = 5381
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i)
  return (h >>> 0).toString(36)
})()
