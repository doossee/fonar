import { reached } from './bookmark.js'
import { markEdges } from './edges.js'
import { LESSONS } from './lessons.js'
import { PAGES } from './pages/index.js'
import { TELLS_AFTER } from './pages/parts.js'
import { FIRST_NEWS, NEWS, SIGNS } from './pages/signs.js'
import { el } from './ink.js'
import { lawOf, sheetOf, spoken, tie } from './sheet.js'
import { createSlate } from './slate.js'
import { TASKS } from './tasks/index.js'
import { givenValues, isMeasured } from './tasks/draw.js'
import { CHECKPOINTS } from './world.js'
import { BOOK, ROUTE, CLOSING } from './route.js'

const $ = (id) => document.getElementById(id)
const STORE = 'lantern.pages.by-id'
const FIRST_STORE = 'lantern.pages'
const FIRST_ORDER = { 1: 'crate', 2: 'weight', 3: 'lever', 4: 'swing' }
const idOf = (index) => CHECKPOINTS[index].id
// On a Russian keyboard the letters that look like E and H are on other keys, so both keys of each pair do the same.
export const LIKE = { E: ['KeyE', 'KeyT'], H: ['KeyH', 'KeyY'] }
// A law comes up when the hero has stood for this many seconds, not in the middle of a jump.
const CALM = 0.5
// So many seconds the words about the notebook stay at a place. After that only its button glows, and the machine is free again.
const NEWS_TIME = 8, NEWS_FADE = 0.8
// So wide a notebook has the slate beside the page. The same words stand in index.html.
const WIDE = matchMedia('(min-width:900px) and (min-height:560px)')

// A page that has been saved in another form cannot be shown.
const whole = (page) => ['title', 'text', 'formula', 'note'].every((part) => typeof page?.[part] === 'string')
function load() {
  const read = (key, name) => Object.entries(JSON.parse(localStorage.getItem(key)) ?? {})
    .filter(([id, page]) => name(id) && whole(page)).map(([id, page]) => [name(id), page])
  try {
    // The first notebook was numbered by place.
    return Object.fromEntries([...read(FIRST_STORE, (i) => FIRST_ORDER[i]), ...read(STORE, (id) => id)])
  } catch {
    return {}
  }
}
// In a hint a calculation is so short that it stays on one line.
const sum = (text) => text.replace(/ ([×:=+−≈]) (?=\d)/g, '\u00a0$1\u00a0')
// Pages of places that had another task when they were written. A new page of the same place does not replace them.
const olderOf = (id) => `${id}.before`
// Cards of the law that were written with the calculation of their night keep only the law.
const isCalculated = (line) => /^[\d(√]/.test(line)
const lawOnly = (formula) => formula.split('\n').filter((line) => !isCalculated(line)).join('\n')
function loadPages() {
  const pages = load()
  for (const page of Object.values(pages)) if (page.night) page.formula = lawOnly(page.formula)
  for (const id of Object.keys(PAGES)) if (pages[id] && !pages[id].night) {
    pages[olderOf(id)] = pages[id]
    delete pages[id]
  }
  return pages
}

// The task of the place, its hints, and the notebook: the page and the slate of the place, its last lost night and all tasks.
// `world()` is the running sim, or undefined before the first picture.
export function createJournal({ replay, toggleLens, nights, world }) {
  const pages = loadPages(), slate = createSlate($('bench'))
  let area = 0, shown = 0, folded = false, waiting = null, tab = 'page', onSlate = null, told = { words: '', time: 0 }, stray = false
  const lawEdges = markEdges($('law'))

  // Another tab may have written pages since.
  const gather = () => Object.assign(pages, { ...loadPages(), ...pages })
  const hasTask = () => idOf(area) in PAGES
  // A solved place has no more misses to wait for, so its lost night is shown only with the calculation.
  function pastOf(id) {
    const lost = nights.past(id)
    return lost && nights.isWon(id) && lost.misses < TELLS_AFTER ? null : lost
  }

  function render() {
    const { task, hints } = LESSONS[idOf(area)], which = shown ? `Подсказка ${shown} из ${hints.length}` : 'Подсказка'
    $('task').textContent = tie(task)
    $('clue').hidden = !shown || folded
    $('clueText').textContent = shown ? tie(sum(spoken(hints[shown - 1]))) : ''
    $('clueNext').hidden = shown === hints.length
    $('clueNext').textContent = `Дальше, ${shown} из\u00a0${hints.length}`
    $('hint').firstChild.textContent = `${!shown || folded ? which : shown < hints.length ? `${which}, дальше` : 'Скрыть подсказку'} `
    const news = hasTask() ? nights.news(idOf(area)) : null
    $('book').classList.toggle('news', Boolean(news))
    const words = news === 'past' ? NEWS : news === 'page' && nights.isNewReader() ? FIRST_NEWS : ''
    if (told.words !== `${area} ${words}`) told = { words: `${area} ${words}`, time: 0 }
    $('news').hidden = !words || told.time > NEWS_TIME + NEWS_FADE
    $('news').classList.toggle('fades', told.time > NEWS_TIME)
    $('news').textContent = tie(words)
  }
  // The time runs while the words can be read: an open hint lies over them.
  function fadeNews(dt) {
    if ($('news').hidden || !$('clue').hidden) return
    const before = told.time
    told.time += dt
    if ([NEWS_TIME, NEWS_TIME + NEWS_FADE].some((end) => before <= end && told.time > end)) render()
  }
  // One hint at a time, so that they never cover the machine; after the last one they begin again.
  // A hint that was put away comes back first: nobody has to read the next one to get rid of it.
  const hint = () => {
    if (!folded) shown = (shown + 1) % (LESSONS[idOf(area)].hints.length + 1)
    folded = false
    render()
  }
  const fold = () => {
    folded = shown > 0
    render()
  }
  const button = (label, onclick) => Object.assign(document.createElement('button'), { textContent: label, onclick })
  function lessonOf(id, far) {
    const index = CHECKPOINTS.findIndex((c) => c.id === id)
    const page = pages[id] ? lawOf(pages[id], id) : el('article', '', el('p', '', tie(LESSONS[id].task)))
    page.dataset.id = id
    // Nobody gets to a place, and by it to the end, past machines that are not solved.
    if (index > far) return page
    if (!pages[id] && index < area) page.append(el('p', 'note', 'ещё не решена'))
    const label = index === area ? 'Начать эту задачу заново' : pages[id] ? 'Вернуться к этой задаче' : 'Начать с этой задачи'
    // `true` begins it anew: a place that has been solved gets another night.
    const go = button(label, () => {
      waiting = null
      $('notebook').close()
      replay(index, index === area)
    })
    page.append(el('div', 'goes', go, ...(pages[id] && id in PAGES ? [button('Прочитать страницу', () => show('read', id))] : [])))
    return page
  }
  function chapterOf({ chapter, title, lessons }, far) {
    const done = lessons.filter((id) => pages[id]).length, older = lessons.map(olderOf).filter((id) => pages[id])
    const state = !lessons.length ? 'ещё не построена' : `решено ${done} из ${lessons.length}`
    const heading = el('h2', '', tie(`${chapter}. ${title}`), el('span', '', state))
    const before = older.length ? [el('h3', '', 'Из прежней игры'), el('p', 'older', 'Задача теперь другая.'), ...older.map((id) => lawOf(pages[id], id))] : []
    return el('section', '', heading, ...lessons.map((id) => lessonOf(id, far)), ...before)
  }
  function showAll() {
    gather()
    const far = reached(Object.keys(pages).map((id) => id.replace('.before', '')))
    $('pages').replaceChildren(...ROUTE.map((part) => chapterOf(part, far)))
    $('source').textContent = BOOK.title
    $('source').href = BOOK.url
    $('closing').textContent = tie(CLOSING)
    const page = $('pages').querySelector(`[data-id=${idOf(area)}]`)
    // The first task of a chapter is shown together with the name of the chapter.
    const chapter = page?.previousElementSibling?.matches('h2') && page.parentElement
    ;(chapter || page)?.scrollIntoView()
  }

  // The numbers of the night that stands in the world, with what has been measured in it so far.
  function openSlate() {
    const id = idOf(area), task = TASKS[id], sim = world(), q = sim?.tasks[id].q ?? nights.tonight(id).q, values = givenValues(task, q)
    const night = `${id} ${JSON.stringify(q)}`, lines = night === onSlate ? slate.lines() : nights.lines(id)
    onSlate = night
    slate.open(task.given.map(({ key, name, how, unknown }) => ({ name, unknown, known: how !== 'measured' || isMeasured(sim?.[id].known, key), ...values[key] })), lines)
  }
  // What has been calculated once the cord is pulled does not belong to the next night.
  function keepSlate() {
    const id = idOf(area), attempt = world()?.tasks[id]
    if (onSlate && attempt?.state === 'set') nights.jot(id, attempt.q, slate.lines())
  }
  const SHEETS = {
    // The page of a solved place, read from the list of all tasks: the slate of tonight does not belong to it.
    read: (id) => sheetOf(PAGES[id].title, PAGES[id].sheet),
    page: (id) => sheetOf(PAGES[id].title, PAGES[id].sheet),
    past: (id) => sheetOf('Прошлая ночь', PAGES[id].past(pastOf(id))),
    signs: () => sheetOf(SIGNS.title, SIGNS.sheet),
  }
  function show(name, id = idOf(area)) {
    tab = name === 'slate' && WIDE.matches ? 'page' : name
    $('notebook').dataset.tab = tab
    for (const button of $('tabs').children) {
      const { tab: own } = button.dataset
      button.hidden = own === 'past' ? !hasTask() || !pastOf(id) : ['page', 'slate'].includes(own) && !hasTask()
      button.setAttribute('aria-current', String(own === (tab === 'read' ? 'all' : tab)))
    }
    if (tab === 'all') return showAll()
    if (tab === 'slate') return
    $('sheet').replaceChildren(SHEETS[tab](id))
    $('sheet').scrollTop = 0
    // Then the arrow keys turn over a long page.
    $('sheet').focus({ preventScroll: true })
  }
  function openBook() {
    const id = idOf(area), news = hasTask() ? nights.news(id) : null
    $('law').hidden = true
    // A law that has not come up yet waits until the notebook is closed.
    if (waiting) waiting.calm = 0
    $('notebook').classList.toggle('calculates', hasTask())
    $('notebook').showModal()
    if (hasTask()) openSlate()
    if (news) nights.read(id)
    show(!hasTask() ? 'all' : news ?? (tab === 'read' || (tab === 'past' && !pastOf(id)) ? 'page' : tab))
    render()
  }
  const book = () => ($('notebook').open ? $('notebook').close() : openBook())
  const switchLens = () => $('lens').setAttribute('aria-pressed', String(toggleLens()))
  const closeLaw = () => { $('law').hidden = true }
  function openLaw(page) {
    $('lawPage').replaceChildren(page)
    // On a phone the button of the law lies where the thumb holds an arrow: letting go of the arrow does not put the law away.
    stray = document.querySelector('#touch .down') !== null
    $('law').hidden = false
    $('law').scrollTop = 0
    lawEdges()
    // Otherwise Enter would also press the button that was used last.
    $('lawClose').focus({ preventScroll: true })
  }

  $('hint').onclick = hint
  $('clueNext').onclick = hint
  $('clueClose').onclick = fold
  $('book').onclick = book
  $('lens').onclick = switchLens
  $('law').addEventListener('pointerdown', () => { stray = false })
  $('lawClose').onclick = ({ detail }) => {
    if (!stray || !detail) closeLaw()
    stray = false
  }
  $('notebookClose').onclick = () => $('notebook').close()
  $('notebook').addEventListener('close', () => {
    keepSlate()
    // The browser gives the focus back to the button, and then the keys of the hero would press it.
    $('book').blur()
  })
  for (const button of $('tabs').children) button.onclick = () => show(button.dataset.tab)
  WIDE.addEventListener('change', () => { if ($('notebook').open) show(tab) })
  // A phone may close a page that is out of sight without a word.
  addEventListener('visibilitychange', () => { if (document.hidden && $('notebook').open) keepSlate() })
  addEventListener('click', (e) => { if (e.detail) e.target.closest('button')?.blur() })

  return {
    // The world waits while a law is being read.
    reading: () => !$('law').hidden || $('notebook').open,
    enter(index) {
      if (index !== area) [shown, folded, tab] = [0, false, 'page']
      area = index
      document.body.dataset.task = idOf(index)
      render()
    },
    passed(sim) {
      // A place with a calculation is done when its machine says so, and its page tells the night by night: true.
      const done = idOf(sim.checkpoint - 1), attempt = sim.tasks[done], law = (!attempt || attempt.state === 'won') && LESSONS[done].law?.(sim)
      if (law) {
        gather()
        pages[done] = attempt ? { ...law, night: true } : law
        try { localStorage.setItem(STORE, JSON.stringify(pages)) } catch { /* the notebook still works until the page is closed */ }
        waiting = { page: lawOf(law, done), calm: 0 }
      }
      this.enter(sim.checkpoint)
    },
    // To be called after every step of the world, `dt` seconds long.
    step({ grounded }, dt) {
      fadeNews(dt)
      if (!waiting || !grounded) return
      waiting.calm += dt
      if (waiting.calm < CALM) return
      openLaw(waiting.page)
      waiting = null
    },
    key(code) {
      if (!$('law').hidden) {
        if (['Enter', 'Escape', ...LIKE.E].includes(code)) closeLaw()
        return LIKE.E.includes(code)
      }
      if (code === 'KeyN') book()
      if ($('notebook').open) return false
      if (LIKE.H.includes(code)) hint()
      if (code === 'Escape') fold()
      if (code === 'KeyQ') switchLens()
      return false
    },
  }
}
