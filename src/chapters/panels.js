import { HERO_KICK, BALL_KICK, HERO_MASS, BALL_MASS } from './physics.js'
import { sawSlipping, needsHint } from './chapter.js'

const number = (v) => v.toLocaleString('ru', { maximumFractionDigits: 1 })
const FEEDBACK = {
  slip: 'Угадал: ноги скользят. Но как тогда добраться до кольца?',
  fast: 'Быстрее не вышло: ногам не от чего оттолкнуться. Как добраться до кольца?',
  same: 'Изменилось всё: ногам не от чего оттолкнуться. Как добраться до кольца?',
}
const FLIGHT = {
  away: 'Угадал: вниз ничто не тянет, и прыжок не кончается.',
  hang: 'Не завис: останавливать его нечему, он так и летит.',
  usual: 'Не как обычно: вниз ничто не тянет, и прыжок не кончается.',
}
const SLOPE_RESULT = {
  slid: 'Съезжает. Трения мало.',
  tooMuch: 'Держится. А можно меньше?',
}
const ORBIT_RESULT = {
  fell: 'Упал. Брось сильнее.',
  far: 'Вернётся, но очень нескоро. Брось слабее.',
  escaped: 'Улетел навсегда. Брось слабее.',
}
const PLANETS = { 'Луна': 1.6, 'Марс': 3.7, 'Земля': 9.8, 'Юпитер': 24.8 }

// show: the controls of the scene; primary: the button that Space presses;
// distance, height and lead: where the camera stands and looks; rise: how closely it follows a jump.
const VIEW = { distance: 13.2, height: 1.1, lead: 3, rise: 0.4 }
const CARD_VIEW = { ...VIEW, height: 2.6 }
const JUMP_VIEW = { ...VIEW, distance: 17, height: 2.6, lead: 0.5 }
export const SCENES = {
  walk: { ...VIEW, show: ['move', 'arrows', 'act'], primary: 'act' },
  predict: CARD_VIEW,
  noFriction: { ...VIEW, show: ['move', 'arrows', 'act'], primary: 'act' },
  law: CARD_VIEW,
  slope: { ...VIEW, lead: 1, show: ['frictionPanel', 'release'], primary: 'release' },
  slopeLaw: { ...CARD_VIEW, lead: 1 },
  free: { ...VIEW, lead: 1, show: ['move', 'arrows', 'act', 'frictionPanel', 'tiltPanel'], primary: 'act' },
  jump: { ...JUMP_VIEW, show: ['move', 'jump'], primary: 'jump' },
  predictG: { ...JUMP_VIEW, height: 4 },
  noGravity: { ...JUMP_VIEW, rise: 0.85, show: ['move', 'arrows', 'jump'], primary: 'jump' },
  findG: { ...JUMP_VIEW, show: ['move', 'jump', 'gravityPanel'], primary: 'jump' },
  gLaw: { ...JUMP_VIEW, height: 4.6 },
  predictDrop: { ...JUMP_VIEW, height: 5, lead: 2 },
  drop: { ...JUMP_VIEW, lead: 2, slow: 0.3 },
  dropLaw: { ...JUMP_VIEW, height: 4, lead: 2 },
  orbit: { ...VIEW, distance: 44, height: -7.5, lead: 0, show: ['launchPanel'], primary: 'launch' },
  orbitLaw: { ...VIEW, distance: 50, height: -3, lead: 0 },
  freeG: { ...JUMP_VIEW, lead: 2, show: ['move', 'arrows', 'act', 'jump', 'gravityPanel'], primary: 'jump' },
}

export const CARDS = {
  predict: {
    title: 'Что будет, если убрать трение?',
    guesses: { fast: 'Побежит быстрее', slip: 'Ноги будут скользить', same: 'Ничего не изменится' },
  },
  law: {
    title: 'Ты толкнул мяч, а мяч толкнул тебя',
    formula: `${BALL_MASS} кг × ${number(BALL_KICK)} м/с = ${HERO_MASS} кг × ${number(HERO_KICK)} м/с`,
    note: 'Третий закон Ньютона. Ракета летит так же: отбрасывает газ назад.',
    next: { slope: 'Дальше' },
  },
  slopeLaw: {
    title: 'Склон тянет вниз, трение держит так же сильно',
    formula: 'нужное трение = tg 20° ≈ 0,36',
    note: 'Чем круче склон, тем больше нужно трения.',
    next: { jump: 'Дальше: гравитация', free: 'Играть свободно' },
  },
  predictG: {
    title: 'Что будет, если убрать гравитацию и прыгнуть?',
    guesses: { hang: 'Зависнет в воздухе', away: 'Улетит и не вернётся', usual: 'Прыгнет как обычно' },
  },
  gLaw: {
    title: 'Это гравитация Марса',
    formula: 'высота = 5² : (2 × 3,7) ≈ 3,4 м',
    note: 'Скорость прыжка в квадрате делим на удвоенную гравитацию. На Земле тот же прыжок даёт 1,3 м.',
    next: { predictDrop: 'Дальше' },
  },
  predictDrop: {
    title: 'Какой шар упадёт первым?',
    guesses: { heavy: 'Тяжёлый, 8 кг', light: 'Лёгкий, 0,5 кг', same: 'Упадут вместе' },
  },
  dropLaw: {
    title: 'Упали вместе',
    formula: '78,4 Н : 8 кг = 4,9 Н : 0,5 кг = 9,8 м/с²',
    note: 'Тяжёлый тянет сильнее, но и разогнать его труднее. Воздуха в этом мире ещё нет: с ним перо отстало бы.',
    next: { orbit: 'Дальше' },
  },
  orbitLaw: {
    title: 'Мяч всё время падает, но промахивается мимо земли',
    formula: 'ровный круг здесь ≈ 7,1 м/с, у Земли ≈ 7,9 км/с',
    note: 'Это орбита. Так же падают вокруг Земли спутники и Луна.',
    next: { freeG: 'Играть свободно' },
  },
}

export function gravityName(g) {
  const planet = Object.entries(PLANETS).find(([, value]) => Math.abs(value - g) < 0.06)
  return planet ? `${number(g)} ${planet[0]}` : number(g)
}

const TASKS = {
  walk: () => 'Доберись до кольца',
  noFriction(ch) {
    if (needsHint(ch)) return 'От земли не оттолкнуться. А что у тебя в руках?'
    return sawSlipping(ch) ? FEEDBACK[ch.guess] : 'Трения больше нет. Доберись до кольца'
  },
  slope: (ch) => SLOPE_RESULT[ch.result] ?? 'Найди самое маленькое трение, при котором Искра не съедет',
  jump: () => 'Допрыгни до кольца',
  noGravity(ch) {
    if (ch.world.hero.y > 1.5) return FLIGHT[ch.guess]
    if (sawSlipping(ch)) return 'Идти тоже нельзя: ничто не прижимает к земле, и трения нет. Прыгни'
    return 'Гравитации больше нет. Прыгни'
  },
  findG(ch) {
    if (ch.result === 'lost') return 'Улетел. Гравитации слишком мало.'
    if (ch.result === 'low') return `Долетел на ${number(ch.apex)} м. Кольцо выше.`
    if (ch.result === 'high') return `Долетел на ${number(ch.apex)} м. Кольцо ниже.`
    return 'Подбери гравитацию, чтобы прыгнуть ровно до кольца'
  },
  drop: () => 'Смотри, кто коснётся земли первым',
  orbit: (ch) => ORBIT_RESULT[ch.result] ?? 'Брось мяч так, чтобы он облетел планету и вернулся в руки',
}
export const taskText = (ch) => TASKS[ch.scene]?.(ch) ?? ''
