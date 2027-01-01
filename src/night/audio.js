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
// The hands take hold of a crank, and of a load on its rail.
const grasp = () => { hiss(1200, 0.05, 0.24); tone(230, 170, 0.07, 0.08) }
const grip = () => { hiss(900, 0.06, 0.3); tone(190, 140, 0.08, 0.1) }
const SOUNDS = {
  step: () => { hiss(240 + Math.random() * 120, 0.1, 0.42); hiss(1500 + Math.random() * 900, 0.05, 0.1) },
  jump: () => hiss(500, 0.16, 0.24),
  land: (strength = 0.5) => { hiss(150, 0.2, 0.35 + strength); hiss(900, 0.1, 0.1 + strength * 0.2) },
  take: () => { tone(180, 620, 0.5, 0.12, 0.08); hiss(1800, 0.4, 0.04, 0.2) },
  give: () => { tone(560, 130, 0.45, 0.16, 0.02); hiss(300, 0.25, 0.1) },
  plate: () => { tone(95, 55, 0.35, 0.4); hiss(700, 0.12, 0.3) },
  break: () => { hiss(650, 0.5, 0.7); hiss(1600, 0.25, 0.5); tone(80, 40, 0.6, 0.4) },
  crank: () => { for (let i = 0; i < 4; i++) setTimeout(() => { hiss(900, 0.06, 0.3); tone(240, 170, 0.05, 0.05) }, i * 90) },
  shoe: grip, box: grip, foot: grip, lead: grip,
  scales: () => { hiss(1400, 0.05, 0.2); tone(300, 240, 0.09, 0.07); setTimeout(() => { hiss(1900, 0.05, 0.22); tone(560, 540, 0.4, 0.04) }, 300) },
  platform: () => { hiss(900, 0.06, 0.28); tone(210, 150, 0.08, 0.1); setTimeout(() => { hiss(420, 0.3, 0.14, 0.05); tone(74, 104, 0.6, 0.1, 0.1) }, 110) },
  top: () => { hiss(700, 0.08, 0.2); tone(120, 90, 0.12, 0.1) },
  back: () => { hiss(420, 0.1, 0.26); tone(96, 64, 0.2, 0.16) },
  winch: grasp, brake: grasp, length: grasp, speed: grasp, seat: grasp, force: grasp, hour: grasp,
  stroke: () => { hiss(2600, 0.03, 0.26); tone(523, 520, 2.4, 0.13); tone(1244, 1238, 1.3, 0.045) },
  snaps: () => { hiss(2000, 0.04, 0.34); tone(420, 300, 0.05, 0.08); setTimeout(() => { hiss(1500, 0.05, 0.24); tone(260, 190, 0.06, 0.07) }, 430) },
  sack: () => { hiss(260, 0.35, 0.5); hiss(1400, 0.3, 0.12, 0.03); tone(84, 52, 0.35, 0.24) },
  counter: () => { for (let i = 0; i < 3; i++) setTimeout(() => hiss(1900, 0.04, 0.16), i * 110); tone(82, 98, 0.9, 0.1, 0.2) },
  docks: () => { hiss(520, 0.12, 0.3); tone(110, 74, 0.25, 0.18) },
  spring: () => { hiss(1700, 0.05, 0.3); tone(300, 520, 0.16, 0.08); tone(180, 90, 0.2, 0.08, 0.04) },
  pegs: () => { hiss(1300, 0.04, 0.3); tone(520, 420, 0.09, 0.08) },
  pressed: () => { hiss(700, 0.14, 0.34); tone(100, 58, 0.4, 0.3) },
  cocked: () => { hiss(1500, 0.05, 0.2); tone(260, 210, 0.08, 0.07) },
  heave: () => { hiss(320, 0.4, 0.35, 0.05); tone(90, 150, 0.5, 0.15, 0.05) },
  bumps: () => { hiss(900, 0.08, 0.34); tone(150, 92, 0.22, 0.2); setTimeout(() => { hiss(1900, 0.04, 0.26); tone(430, 330, 0.06, 0.07) }, 60) },
  nudges: () => { hiss(300, 0.2, 0.34); tone(120, 74, 0.5, 0.22); setTimeout(() => hiss(500, 0.5, 0.14, 0.1), 120) },
  tolls: () => { hiss(2400, 0.03, 0.26); tone(622, 618, 2.6, 0.14); tone(1492, 1484, 1.5, 0.05); tone(130, 80, 0.2, 0.12) },
  peg: () => { hiss(1300, 0.05, 0.26); tone(260, 190, 0.07, 0.07) },
  release: () => hiss(700, 0.07, 0.2),
  iron: () => { hiss(1500, 0.06, 0.3); tone(330, 250, 0.09, 0.09); setTimeout(() => { hiss(1900, 0.05, 0.34); tone(610, 596, 0.5, 0.06) }, 430) },
  notch: () => { hiss(1700, 0.03, 0.16); tone(420, 340, 0.03, 0.03) },
  rope: () => { hiss(600, 0.14, 0.24, 0.03); tone(90, 120, 0.4, 0.12, 0.06) },
  trips: () => { hiss(1500, 0.06, 0.34); tone(300, 210, 0.08, 0.12); setTimeout(() => { hiss(420, 0.12, 0.34); tone(130, 90, 0.14, 0.16) }, 120) },
  stone: () => { hiss(600, 0.12, 0.22, 0.02); hiss(1700, 0.04, 0.2); tone(300, 220, 0.06, 0.06) },
  pulled: () => { hiss(500, 0.4, 0.2, 0.1); tone(70, 130, 0.7, 0.2, 0.1); setTimeout(() => tone(880, 872, 1.2, 0.05), 90) },
  chip: () => { hiss(1900, 0.05, 0.12); tone(520, 430, 0.04, 0.04) },
  marked: () => hiss(3200, 0.09, 0.14, 0.02),
  swept: () => hiss(2600, 0.16, 0.1, 0.04),
  seam: () => { hiss(900, 0.14, 0.2, 0.03); tone(150, 120, 0.09, 0.08) },
  lid: () => { hiss(1500, 0.05, 0.36); tone(190, 120, 0.12, 0.2) },
  lidshut: () => { hiss(1000, 0.08, 0.34); tone(160, 105, 0.1, 0.18) },
  pan: () => { hiss(260, 0.18, 0.5); tone(96, 58, 0.45, 0.32); setTimeout(() => tone(330, 322, 0.6, 0.04), 120) },
  straw: () => { hiss(2300, 0.3, 0.16, 0.04); hiss(420, 0.12, 0.16) },
  siding: () => { for (let i = 0; i < 5; i++) setTimeout(() => { hiss(1300, 0.04, 0.16); tone(250, 190, 0.04, 0.03) }, i * 130) },
  shunts: () => { hiss(1100, 0.06, 0.26); tone(210, 150, 0.08, 0.09) },
  sends: () => { hiss(700, 0.12, 0.2, 0.02); tone(150, 105, 0.14, 0.1) },
  grips: () => { hiss(1500, 0.5, 0.12, 0.05); hiss(420, 0.14, 0.24); tone(130, 92, 0.16, 0.12) },
  loosens: () => { hiss(1900, 0.05, 0.22); tone(290, 210, 0.07, 0.08) },
  clacks: () => { hiss(1700, 0.05, 0.3); tone(420, 330, 0.09, 0.09) },
  loads: () => { hiss(500, 0.1, 0.24); tone(150, 104, 0.18, 0.12) },
  couples: () => { hiss(1600, 0.06, 0.44); hiss(220, 0.16, 0.42); tone(380, 270, 0.14, 0.14); setTimeout(() => { hiss(2300, 0.05, 0.26); tone(560, 540, 0.3, 0.05) }, 110) },
  level: () => { tone(495, 490, 1.6, 0.09); tone(1190, 1180, 0.9, 0.03) },
  halts: () => { hiss(380, 0.2, 0.22); tone(105, 74, 0.26, 0.12) },
  won: () => { hiss(2100, 0.05, 0.34); tone(700, 688, 0.7, 0.09) },
  freed: () => { hiss(1900, 0.05, 0.36); tone(320, 230, 0.07, 0.1) },
  down: () => { hiss(300, 0.16, 0.5); tone(110, 70, 0.3, 0.28) },
  strikes: () => { hiss(170, 0.2, 0.5); tone(70, 46, 0.4, 0.26) },
  taut: () => { hiss(520, 0.16, 0.3); tone(120, 84, 0.5, 0.18); setTimeout(() => hiss(2300, 0.12, 0.1), 60) },
  tries: () => { hiss(2200, 0.04, 0.26); tone(480, 420, 0.06, 0.08) },
  strokes: () => { hiss(1900, 0.05, 0.22); tone(880, 872, 1.8, 0.13); tone(1760, 1750, 1, 0.04) },
  toss: () => { hiss(1500, 0.05, 0.26); tone(420, 300, 0.09, 0.08) },
  patter: () => { hiss(420, 0.09, 0.42); tone(150, 105, 0.12, 0.14) },
  boxed: () => { hiss(420, 0.14, 0.42); tone(120, 80, 0.26, 0.24); setTimeout(() => hiss(1900, 0.1, 0.16), 130) },
  unlocks: () => { hiss(1700, 0.05, 0.32); tone(330, 240, 0.08, 0.1); setTimeout(() => { hiss(260, 2.6, 0.2, 0.6); tone(58, 78, 2.4, 0.09, 0.6) }, 180) },
  rim: () => { hiss(1400, 0.06, 0.4); tone(410, 396, 0.5, 0.09); tone(130, 90, 0.16, 0.16) },
  shield: () => { hiss(330, 0.18, 0.5); tone(98, 62, 0.34, 0.28) },
  sinks: () => { hiss(520, 0.5, 0.28, 0.02); tone(74, 48, 0.5, 0.14) },
  fire: () => { hiss(2100, 0.05, 0.3); tone(300, 520, 0.09, 0.09) },
  knocks: () => { hiss(900, 0.06, 0.36); tone(260, 190, 0.1, 0.14) },
  clicks: () => { hiss(2600, 0.03, 0.3); tone(980, 940, 0.35, 0.1); tone(1660, 1630, 0.16, 0.05) },
  flung: () => { hiss(700, 0.22, 0.34); tone(120, 240, 0.24, 0.16) },
  netted: () => { hiss(900, 0.2, 0.26, 0.02); tone(110, 74, 0.4, 0.2) },
  lowers: () => { hiss(1700, 0.05, 0.32); tone(330, 240, 0.08, 0.1); setTimeout(() => { hiss(700, 1.5, 0.12, 0.4); tone(92, 70, 1.6, 0.09, 0.4) }, 120) },
  spans: () => { hiss(300, 0.2, 0.46); tone(92, 56, 0.36, 0.3) },
  hoop: () => { hiss(1200, 0.07, 0.3); tone(300, 262, 0.3, 0.09) },
  thumps: () => { hiss(240, 0.14, 0.4); tone(96, 64, 0.2, 0.18) },
  rustles: () => { hiss(2300, 0.7, 0.14, 0.05); setTimeout(() => hiss(1500, 0.6, 0.12, 0.08), 160) },
  night: () => { tone(196, 147, 2.2, 0.07, 0.5); tone(98, 73, 2.4, 0.09, 0.7) },
  stop: () => { hiss(1100, 0.3, 0.2); tone(120, 60, 0.3, 0.25) },
  lift: () => { tone(110, 90, 0.5, 0.2, 0.03); hiss(700, 0.3, 0.2, 0.05) },
  plank: () => { hiss(900, 0.06, 0.26); for (let i = 1; i < 5; i++) setTimeout(() => { hiss(1500, 0.03, 0.14); tone(330, 270, 0.03, 0.03) }, i * 230) },
  pegged: () => { hiss(1300, 0.05, 0.24); tone(240, 180, 0.08, 0.09) },
  stuck: () => { tone(92, 74, 0.7, 0.16, 0.12); hiss(300, 0.5, 0.16, 0.15) },
  crash: () => { hiss(650, 0.3, 0.5); tone(90, 46, 0.5, 0.34); setTimeout(() => { hiss(2000, 0.05, 0.3); tone(420, 330, 0.12, 0.1) }, 140) },
  pebble: () => { hiss(1300, 0.05, 0.16); tone(300, 240, 0.05, 0.05) },
  ferrybell: () => { tone(740, 734, 1.8, 0.12); tone(1770, 1760, 0.9, 0.035); hiss(1700, 0.04, 0.12) },
  arrives: () => { hiss(500, 0.3, 0.2, 0.05); tone(587, 584, 1.1, 0.08) },
  swing: () => { hiss(1500, 0.04, 0.24); tone(392, 380, 0.16, 0.08) },
  hooks: () => { hiss(1500, 0.07, 0.4); tone(240, 130, 0.2, 0.2); setTimeout(() => { hiss(2300, 0.05, 0.28); tone(700, 688, 0.8, 0.07) }, 110) },
  claps: () => { hiss(1200, 0.08, 0.4); tone(180, 96, 0.3, 0.24) },
  lands: () => { hiss(420, 0.14, 0.4); tone(140, 88, 0.22, 0.2) },
  trial: () => { hiss(900, 0.1, 0.24); tone(190, 260, 0.4, 0.07, 0.08) },
  drip: () => tone(1250 + Math.random() * 350, 900, 0.05, 0.022),
  clack: () => { hiss(1500, 0.06, 0.55); tone(230, 120, 0.12, 0.26); setTimeout(() => { hiss(420, 0.4, 0.26, 0.04); tone(90, 60, 0.3, 0.14) }, 130) },
  hook: () => { hiss(1300, 0.07, 0.6); tone(210, 120, 0.12, 0.25); hiss(700, 0.55, 0.2, 0.12) },
  bar: () => { tone(420, 408, 0.5, 0.09); tone(150, 108, 0.4, 0.14, 0.04); setTimeout(() => hiss(1500, 0.7, 0.12, 0.2), 500) },
  clank: () => { hiss(2300, 0.07, 0.4); tone(540, 520, 0.9, 0.12); tone(1310, 1290, 0.5, 0.04) },
  net: () => { hiss(520, 0.5, 0.3, 0.03); tone(74, 110, 0.4, 0.14, 0.04) },
  flop: () => { hiss(1100, 0.35, 0.3); hiss(170, 0.18, 0.45); tone(80, 52, 0.3, 0.22) },
  pole: () => hiss(480, 0.18, 0.22),
  held: () => { hiss(2400, 0.05, 0.3); tone(880, 862, 0.6, 0.06) },
  shoot: () => { hiss(700, 0.3, 0.12, 0.08); tone(160, 230, 0.35, 0.05, 0.05) },
  shot: () => { hiss(2300, 0.05, 0.22); tone(310, 180, 0.14, 0.08) },
  flash: () => { tone(300, 1300, 0.35, 0.05, 0.03); hiss(3000, 0.4, 0.08, 0.03) },
  chips: () => { hiss(1500, 0.06, 0.16); hiss(700, 0.14, 0.1) },
  bead: () => { hiss(2600, 0.025, 0.24); tone(940, 900, 0.05, 0.06) },
  counted: () => { hiss(2600, 0.025, 0.24); tone(940, 900, 0.05, 0.06); setTimeout(() => tone(1320, 1312, 0.9, 0.05), 90) },
  weigh: () => { hiss(1500, 0.05, 0.16); tone(300, 260, 0.06, 0.05) },
  perched: () => { hiss(2300, 0.04, 0.2); tone(760, 742, 0.35, 0.04) },
  tipped: () => { tone(92, 60, 0.45, 0.2); hiss(260, 0.18, 0.4) },
  latched: () => { hiss(1700, 0.05, 0.36); tone(150, 96, 0.14, 0.2); setTimeout(() => { hiss(2100, 0.05, 0.3); tone(540, 520, 0.3, 0.05) }, 210) },
  flewby: () => hiss(620, 0.5, 0.16, 0.15),
  slide: () => hiss(2700, 0.6, 0.16, 0.22),
  taken: () => { tone(520, 120, 1, 0.14, 0.05); tone(1040, 1030, 1.8, 0.03, 0.4) },
  caught: () => { hiss(2400, 0.06, 0.34); tone(880, 862, 0.7, 0.07); tone(120, 500, 0.6, 0.13, 0.08) },
  burns: () => { tone(240, 1700, 0.9, 0.14, 0.35); hiss(3000, 0.9, 0.2, 0.35) },
  hits: () => { hiss(160, 0.3, 0.6); tone(90, 48, 0.35, 0.35) },
  deep: () => { tone(280, 58, 1.8, 0.14, 0.15); hiss(380, 1.5, 0.2, 0.5) },
  balls: () => { hiss(1000, 0.06, 0.24); tone(230, 165, 0.07, 0.08) },
  cords: () => { hiss(520, 0.1, 0.2, 0.01); tone(150, 110, 0.12, 0.06) },
  sent: () => hiss(700, 0.09, 0.16, 0.02),
  tops: () => hiss(900, 0.3, 0.05, 0.12),
  over: () => hiss(420, 0.14, 0.16, 0.02),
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
export const sounds = (name) => name in SOUNDS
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
