// ponytail: localStorage, not IndexedDB, so it applies before first render. Set from the Settings screen.
export type Theme = 'system' | 'light' | 'dark'
const KEY = 'theme'
const media = matchMedia('(prefers-color-scheme: dark)')

export const getTheme = (): Theme => (localStorage.getItem(KEY) as Theme) || 'system'

export function applyTheme(t: Theme = getTheme()) {
  const dark = t === 'dark' || (t === 'system' && media.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

export function setTheme(t: Theme) {
  localStorage.setItem(KEY, t)
  applyTheme(t)
}

media.addEventListener('change', () => applyTheme())
