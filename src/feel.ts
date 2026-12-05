// Haptics and sounds, both switchable in Settings. Sounds are off by default.
import { store } from './db/store'

let tapper: HTMLLabelElement | undefined
/** A light tap. iPhone Safari has no Vibration API; toggling a hidden switch control taps instead (iOS 18+). */
export function haptic() {
  if (!store.settings.haptics) return
  if (navigator.vibrate) { navigator.vibrate(10); return }
  if (!tapper) {
    tapper = document.createElement('label')
    tapper.setAttribute('aria-hidden', 'true')
    tapper.style.display = 'none'
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', tabIndex: -1 })
    box.setAttribute('switch', '')
    tapper.append(box)
    document.body.append(tapper)
  }
  tapper.click()
}

const TONES = { good: [880], miss: [196], win: [523, 659, 784, 1047] }
let ctx: AudioContext | undefined
/** A short synthesized blip: no audio files to download. */
export function sound(kind: keyof typeof TONES) {
  if (!store.settings.sound) return
  ctx ??= new AudioContext()
  void ctx.resume()
  TONES[kind].forEach((hz, i) => {
    const t = ctx!.currentTime + i * 0.08
    const osc = ctx!.createOscillator(), gain = ctx!.createGain()
    osc.type = 'triangle'
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.2, t + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14)
    osc.connect(gain).connect(ctx!.destination)
    osc.start(t)
    osc.stop(t + 0.15)
  })
}
