let ctx, noise
const loops = {}

// Browsers allow sound only after a key press or a touch, and on a phone a touch counts when the finger leaves the screen.
export function unlock() {
  if (ctx.state !== 'running') ctx.resume()
}
// Takes a tenth of a second, so it has to be over before the first key makes the child go.
export function prepare() {
  ctx = new AudioContext()
  noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  loop(noise, 260, 0.5, 0.055)
  loop(noise, 90, 2, 0.12)
  Object.assign(loops, {
    scrape: loop(noise, 420, 1.5), belt: loop(clatter(5), 700, 0.6), wheels: loop(noise, 190, 1.1),
    star: loop(chord([98, 98.5, 147, 147.25, 196.5, 294.25]), 170, 0.4),
  })
  // The endless sounds would go on in a tab that nobody looks at.
  document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()))
}
function loop(buffer, frequency, Q, gain = 0) {
  const source = new AudioBufferSourceNode(ctx, { buffer, loop: true })
  const filter = new BiquadFilterNode(ctx, { type: 'bandpass', frequency, Q })
  const out = new GainNode(ctx, { gain })
  source.connect(filter).connect(out).connect(ctx.destination)
  source.start(0, Math.random() * buffer.duration)
  return { source, out, level: 0 }
}
// One second with `knocks` even knocks of wood on wood.
function clatter(knocks) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = buffer.getChannelData(0)
  const between = ctx.sampleRate / knocks
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (0.1 + Math.exp((-(i % between) / ctx.sampleRate) * 60))
  return buffer
}
// Four seconds of a few pure tones; two that lie close together swell and fade. Each comes round whole, so the end joins on.
function chord(tones) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++)
    data[i] = tones.reduce((sum, tone, k) => sum + Math.sin((i / ctx.sampleRate) * tone * 2 * Math.PI) / (16 + k * 6), 0)
  return buffer
}
function fade(gain, seconds, attack = 0.005) {
  const g = new GainNode(ctx, { gain: 0.0001 })
  const t = ctx.currentTime
  g.gain.exponentialRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  g.connect(ctx.destination)
  return g
}
// A narrow low band keeps little of the noise, so its gain is raised: equal `gain` sounds equally loud at any frequency.
function hiss(frequency, seconds, gain, attack) {
  const source = new AudioBufferSourceNode(ctx, { buffer: noise })
  const even = Math.sqrt(4000 / frequency)
  source.connect(new BiquadFilterNode(ctx, { type: 'bandpass', frequency, Q: 1 })).connect(fade(gain * even, seconds, attack))
  source.start(0, Math.random() * 3, seconds)
}
function tone(from, to, seconds, gain, attack) {
  const source = new OscillatorNode(ctx, { type: 'sine', frequency: from })
  source.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + seconds)
  source.connect(fade(gain, seconds, attack))
  source.start()
  source.stop(ctx.currentTime + seconds)
}
const SOUNDS = {
  step: () => { hiss(240 + Math.random() * 120, 0.1, 0.42); hiss(1500 + Math.random() * 900, 0.05, 0.1) },
  jump: () => hiss(500, 0.16, 0.24),
  land: (strength = 0.5) => { hiss(150, 0.2, 0.35 + strength); hiss(900, 0.1, 0.1 + strength * 0.2) },
  take: () => { tone(180, 620, 0.5, 0.12, 0.08); hiss(1800, 0.4, 0.04, 0.2) },
  give: () => { tone(560, 130, 0.45, 0.16, 0.02); hiss(300, 0.25, 0.1) },
  plate: () => { tone(95, 55, 0.35, 0.4); hiss(700, 0.12, 0.3) },
  break: () => { hiss(650, 0.5, 0.7); hiss(1600, 0.25, 0.5); tone(80, 40, 0.6, 0.4) },
  crank: () => { for (let i = 0; i < 4; i++) setTimeout(() => { hiss(900, 0.06, 0.3); tone(240, 170, 0.05, 0.05) }, i * 90) },
  cart: () => { tone(70, 130, 0.7, 0.2, 0.1); hiss(500, 0.4, 0.2, 0.1) },
  stop: () => { hiss(1100, 0.3, 0.2); tone(120, 60, 0.3, 0.25) },
  push: () => { hiss(320, 0.4, 0.35, 0.05); tone(90, 150, 0.5, 0.15, 0.05) },
  bell: () => { tone(660, 655, 2.2, 0.16); tone(1580, 1570, 1.2, 0.05) },
  lift: () => { tone(110, 90, 0.5, 0.2, 0.03); hiss(700, 0.3, 0.2, 0.05) },
  belt: () => { hiss(420, 0.16, 0.4); tone(130, 80, 0.16, 0.16); setTimeout(() => hiss(1300, 0.09, 0.22), 420) },
  hand: () => { for (let i = 0; i < 5; i++) setTimeout(() => { hiss(1500, 0.04, 0.24); tone(330, 250, 0.04, 0.04) }, i * 45) },
  bucket: () => { hiss(300, 0.14, 0.4); tone(170, 120, 0.12, 0.12); setTimeout(() => { tone(48, 92, 1.5, 0.2, 0.25); hiss(520, 0.9, 0.12, 0.3) }, 380) },
  arms: () => { hiss(2100, 0.05, 0.4); tone(520, 430, 0.07, 0.1) },
  hook: () => { hiss(1300, 0.07, 0.6); tone(210, 120, 0.12, 0.25); hiss(700, 0.55, 0.2, 0.12) },
  slips: () => hiss(620, 0.6, 0.24, 0.15),
  floor: () => { hiss(900, 0.3, 0.7); hiss(2200, 0.14, 0.4); tone(100, 48, 0.4, 0.35) },
  shuts: () => { hiss(1000, 0.08, 0.34); tone(160, 110, 0.09, 0.16) },
  pole: () => hiss(480, 0.18, 0.22),
  held: () => { hiss(2400, 0.05, 0.3); tone(880, 862, 0.6, 0.06) },
  climb: () => { hiss(1700, 0.08, 0.16); tone(640, 610, 0.16, 0.03) },
  slide: () => hiss(2700, 0.6, 0.16, 0.22),
  taken: () => { tone(520, 120, 1, 0.14, 0.05); tone(1040, 1030, 1.8, 0.03, 0.4) },
  caught: () => { hiss(2400, 0.06, 0.34); tone(880, 862, 0.7, 0.07); tone(120, 500, 0.6, 0.13, 0.08) },
  burns: () => { tone(240, 1700, 0.9, 0.14, 0.35); hiss(3000, 0.9, 0.2, 0.35) },
  hits: () => { hiss(160, 0.3, 0.6); tone(90, 48, 0.35, 0.35) },
  deep: () => { tone(280, 58, 1.8, 0.14, 0.15); hiss(380, 1.5, 0.2, 0.5) },
  weights: () => { hiss(900, 0.06, 0.4); tone(200, 140, 0.1, 0.14); setTimeout(() => hiss(1500, 0.05, 0.2), 130) },
  hooked: () => { hiss(2100, 0.05, 0.34); tone(700, 688, 0.6, 0.09) },
  falls: () => { tone(96, 72, 0.5, 0.34); hiss(210, 0.1, 0.4); hiss(1900, 0.05, 0.36) },
  boom: () => { tone(60, 34, 1.7, 0.34); tone(118, 70, 0.7, 0.17); hiss(120, 0.5, 0.5) },
  thrown: () => hiss(720, 0.55, 0.26, 0.1),
  slipped: () => { tone(170, 92, 0.3, 0.26); hiss(480, 0.16, 0.4); hiss(2600, 0.6, 0.2, 0.06) },
  bough: () => { tone(150, 108, 0.45, 0.16, 0.05); hiss(1900, 0.45, 0.16, 0.04) },
  loose: () => { tone(108, 150, 0.3, 0.1); hiss(2200, 0.5, 0.14, 0.02) },
  landed: () => { tone(78, 50, 0.9, 0.32); hiss(150, 0.2, 0.4) },
  thud: () => { tone(66, 44, 0.6, 0.2); hiss(140, 0.15, 0.26) },
  joint: (strength) => { hiss(210, 0.09, 0.5 * strength); tone(140, 85, 0.09, 0.22 * strength) },
  link: (strength) => { hiss(2300, 0.04, 0.22 * strength); hiss(3700, 0.03, 0.12 * strength) },
  slam: (strength) => { tone(85, 42, 0.4, 0.4 * strength); hiss(520, 0.22, 0.5 * strength); hiss(1900, 0.12, 0.2 * strength) },
  splash: (strength) => { hiss(620, 0.55, 0.5 * strength, 0.02); hiss(2600, 0.4, 0.22 * strength, 0.05) },
  tick: () => tone(820, 780, 0.06, 0.12),
  wings: () => { for (let i = 0; i < 7; i++) setTimeout(() => hiss(480 - i * 20, 0.13, 0.34 - i * 0.04, 0.05), 120 + i * 185) },
  passed: () => { tone(392, 392, 0.9, 0.08, 0.03); setTimeout(() => tone(587, 587, 1.2, 0.07, 0.03), 160) },
  died: () => tone(110, 42, 1.2, 0.3, 0.05),
  lost: () => tone(90, 38, 1.2, 0.3, 0.05),
}
// What happens before the sound is allowed would be heard later, all at once.
export function play(name, strength) {
  if (ctx.state === 'running') SOUNDS[name]?.(strength)
}
// The endless sounds: 'scrape' of a thing over the ground, 'belt', 'wheels' and the song of the 'star'. `level` is 0..1; `rate` tells how much
// faster than recorded the sound is played, for the belt it is the speed in metres per second.
export function setLoop(name, level, rate = 1) {
  const loop = loops[name]
  if (ctx.state !== 'running' || (!level && !loop.level)) return
  loop.level = level
  loop.out.gain.setTargetAtTime(level * 0.5, ctx.currentTime, 0.05)
  loop.source.playbackRate.setTargetAtTime(Math.max(0.1, rate), ctx.currentTime, 0.05)
}
