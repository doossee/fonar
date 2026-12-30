let ctx, noise
let muted = false

// Browsers allow sound only after a click or a key press, so the context is created then.
export function unlock() {
  if (ctx) return
  ctx = new AudioContext()
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
}
export function toggle() {
  muted = !muted
  return muted
}
function envelope(gain, seconds, delay) {
  const g = ctx.createGain()
  const t = ctx.currentTime + delay
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  g.connect(ctx.destination)
  return [g, t]
}
function hiss(frequency, seconds, gain) {
  if (!ctx || muted) return
  const [out, t] = envelope(gain, seconds, 0)
  const source = new AudioBufferSourceNode(ctx, { buffer: noise })
  const filter = new BiquadFilterNode(ctx, { type: 'bandpass', frequency, Q: 1.2 })
  source.connect(filter).connect(out)
  source.start(t, Math.random() * 0.5, seconds)
}
function tone(frequency, seconds, gain, delay = 0) {
  if (!ctx || muted) return
  const [out, t] = envelope(gain, seconds, delay)
  const source = new OscillatorNode(ctx, { type: 'sine', frequency })
  source.connect(out)
  source.start(t)
  source.stop(t + seconds)
}
export const footstep = () => hiss(320, 0.09, 0.5)
export const slide = () => hiss(2600, 0.16, 0.12)
export const whoosh = () => hiss(900, 0.3, 0.4)
export const bounce = (speed) => tone(170, 0.16, Math.min(0.35, speed * 0.07))
export const leap = () => tone(330, 0.18, 0.1)
export const chime = () => [523, 659, 784].forEach((f, i) => tone(f, 0.7, 0.14, i * 0.11))
