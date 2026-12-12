import { assetUrl } from './assets'
import type { Profile } from './cards'

let context: AudioContext | undefined
let muted = false
let effects = true
let volume = 0
type Track = 'menu' | 'battle'
let current: Track = 'menu'
type Player = { audio: HTMLAudioElement; gain: GainNode; pauseTimer?: number }
const players = new Map<Track, Player>()

export function configureAudio(p: Profile, playing: boolean) {
  muted = p.mute
  effects = p.effects
  volume = p.musicVolume / 100
  current = playing ? 'battle' : 'menu'
  syncMusic()
}

// Keep the position of each track. Route music through Web Audio so volume
// and fades also work on mobile browsers with a read-only media volume.
export function syncMusic() {
  if (!context) return
  const audible = !muted && volume > 0 && !document.hidden
  if (audible && !players.has(current)) {
    const audio = new Audio(assetUrl('/assets/music/' + current + '.mp3'))
    audio.loop = true
    const gain = context.createGain()
    gain.gain.value = 0
    context.createMediaElementSource(audio).connect(gain).connect(context.destination)
    players.set(current, { audio, gain })
  }
  for (const [track, player] of players) {
    const { audio, gain } = player
    const active = audible && current === track
    clearTimeout(player.pauseTimer)
    const level = gain.gain
    const now = context.currentTime
    level.cancelScheduledValues(now)
    if (active) {
      level.setTargetAtTime(volume, now, audio.paused ? 0.22 : 0.04)
      if (audio.paused)
        void audio.play().catch(() => {
          /* retry on the next gesture */
        })
    } else if (audible && !audio.paused) {
      level.setTargetAtTime(0, now, 0.1)
      player.pauseTimer = window.setTimeout(() => audio.pause(), 550)
    } else {
      level.setValueAtTime(0, now)
      audio.pause()
    }
  }
}
export function unlock() {
  if (muted || !window.AudioContext) return
  context ??= new AudioContext()
  if (context.state === 'suspended') void context.resume()
  if (volume > 0 && players.get(current)?.audio.paused !== false) syncMusic()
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
export function sound(type: 'tick' | 'card' | 'drum' | 'win' | 'turn' | 'pass' | 'flip') {
  if (muted || !effects || !context) return
  const ctx = context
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
