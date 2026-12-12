let context: AudioContext | undefined
let muted = false
export function setMute(v: boolean) {
  muted = v
}
export function unlock() {
  if (muted || !window.AudioContext) return
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
}
function tone(hz: number, length: number, gain: number, delay = 0, end = hz) {
  const ctx = context!,
    t = ctx.currentTime + delay
  const o = ctx.createOscillator(),
    v = ctx.createGain()
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(end, t + length * 0.75)
  v.gain.setValueAtTime(0, t)
  v.gain.linearRampToValueAtTime(gain, t + 0.004)
  v.gain.exponentialRampToValueAtTime(0.0001, t + length)
  o.connect(v).connect(ctx.destination)
  o.start(t)
  o.stop(t + length + 0.02)
}
function pluck(hz: number, t = 0) {
  tone(hz, 0.88, 0.092, t, hz * 0.996)
  tone(hz * 2.004, 0.5, 0.034, t)
  tone(hz * 3.01, 0.26, 0.022, t)
  tone(hz * 5.06, 0.17, 0.011, t)
}
export function sound(type: 'tick' | 'card' | 'drum' | 'win' | 'turn' | 'pass' | 'flip' | 'koi') {
  if (muted || !context) return
  const ctx = context
  if (type === 'koi') {
    for (const t of [0, 0.14]) {
      tone(890, 0.085, 0.13, t, 715)
      tone(1830, 0.055, 0.065, t, 1720)
    }
    pluck(659, 0.24)
  }
  if (type === 'tick') {
    tone(940, 0.065, 0.038)
    tone(1425, 0.05, 0.024)
  }
  if (type === 'turn') pluck(587)
  if (type === 'pass') pluck(294)
  if (type === 'flip') {
    pluck(880)
    pluck(1174, 0.1)
  }
  if (type === 'win') [294, 440, 523, 659, 880, 1174].forEach((v, i) => pluck(v, i * 0.12))
  if (type === 'drum' || type === 'win') {
    tone(142, 0.55, 0.28, 0, 48)
    tone(245, 0.34, 0.11, 0, 90)
    tone(64, 0.55, 0.17)
  }
  if (type === 'card') {
    const noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.11), ctx.sampleRate)
    const a = noise.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = (Math.random() - 0.5) * Math.exp((-i / a.length) * 7) * 0.53
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.connect(ctx.destination)
    src.start()
    tone(610, 0.07, 0.18, 0, 320)
    tone(194, 0.14, 0.21, 0, 79)
    tone(1250, 0.06, 0.055, 0.016)
  }
}
