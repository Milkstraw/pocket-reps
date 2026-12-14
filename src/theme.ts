// ponytail: localStorage, not IndexedDB, so it applies before first render. Set from the Settings screen.
export type Theme = 'system' | 'light' | 'dark'
const KEY = 'theme'
const media = matchMedia('(prefers-color-scheme: dark)')
const BARS = { light: '#f7f4ee', dark: '#191817' } // the status bar and launch color: the page canvas

export const getTheme = (): Theme => (localStorage.getItem(KEY) as Theme) || 'system'

export function applyTheme(t: Theme = getTheme()) {
  const mode = t === 'dark' || (t === 'system' && media.matches) ? 'dark' : 'light'
  document.documentElement.dataset.theme = mode
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BARS[mode])
}

export function setTheme(t: Theme) {
  localStorage.setItem(KEY, t)
  applyTheme(t)
}

media.addEventListener('change', () => applyTheme())

/** Color pairings from Hard Edge UI, in Settings order. 'phase' follows the current phase's pairing from the manifest. */
export const PAIRINGS = [
  { id: 'caution', name: 'Caution', primary: '#ffd84d', hero: '#ff5a36' },
  { id: 'concrete', name: 'Concrete', primary: '#e9e5dc', hero: '#ff5a36' },
  { id: 'pool', name: 'Pool', primary: '#8ec5ff', hero: '#ffd84d' },
  { id: 'mint', name: 'Mint', primary: '#7fe0b8', hero: '#ff6fb5' },
  { id: 'lilac', name: 'Lilac', primary: '#c9b6ff', hero: '#3ddc84' },
  { id: 'peach', name: 'Peach', primary: '#ffb38a', hero: '#2f4bff' },
] as const
const PAIR_KEY = 'pairing'

/** The saved choice: 'phase' or a pairing id. */
export const getPairing = (): string => localStorage.getItem(PAIR_KEY) || 'phase'

/** The pairing to show: the saved override, else the phase's own. */
export const pairingFor = (phasePairing: string) => (getPairing() === 'phase' ? phasePairing : getPairing())

export function setPairing(choice: string, phasePairing: string) {
  localStorage.setItem(PAIR_KEY, choice)
  document.documentElement.dataset.pairing = pairingFor(phasePairing)
}
