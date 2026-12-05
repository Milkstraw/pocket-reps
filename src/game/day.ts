import { rules } from './rules'

/** Start of the study day containing `now` (days begin at rules.dayStartHour). */
export function dayStart(now = new Date()): Date {
  const d = new Date(now)
  if (d.getHours() < rules.dayStartHour) d.setDate(d.getDate() - 1)
  d.setHours(rules.dayStartHour, 0, 0, 0)
  return d
}

/** YYYY-MM-DD of the study day containing `now`. */
export function dayKey(now = new Date()): string {
  const d = dayStart(now)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
