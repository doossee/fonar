import { LESSONS } from './lessons.js'
import { sketchOf } from './look/sketches.js'
import { CHECKPOINTS } from './world.js'
import { BOOK, ROUTE, LATER } from './route.js'

const $ = (id) => document.getElementById(id)
const STORE = 'lantern.pages.by-id'
const FIRST_STORE = 'lantern.pages'
const FIRST_ORDER = { 1: 'crate', 2: 'weight', 3: 'lever', 4: 'swing' }
const idOf = (index) => CHECKPOINTS[index].id
// On a Russian keyboard the letters that look like E and H are on other keys, so both keys of each pair do the same.
export const LIKE = { E: ['KeyE', 'KeyT'], H: ['KeyH', 'KeyY'] }
// A law comes up when the hero has stood for this many seconds, not in the middle of a jump.
const CALM = 0.5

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
// A short word does not hang at the end of a line, a number stays with its unit, and a sign never begins a line.
const tie = (text) => text
  .replace(/(^|[\s(«])((?:(?:\p{L}{1,2}|над|под|без|для|при|раз) )+)/gu, (all, before, words) => before + words.replace(/ /g, '\u00a0'))
  .replace(/(\d) (?=(м|с|кг|Н|метр\p{L}*|секунд\p{L}*)(?!\p{L}))/gu, '$1\u00a0').replace(/м\/с/g, 'м/\u2060с').replace(/ (?=[×=:<>≈−+] )/g, '\u00a0').replace(/× /g, '×\u00a0')
// In a hint a calculation is so short that it stays on one line.
const sum = (text) => text.replace(/ ([×:=+−≈]) (?=\d)/g, '\u00a0$1\u00a0')
// A phone has no keys, there the button with the lantern does the same.
const touch = matchMedia('(pointer: coarse)').matches
const spoken = (text) => (touch ? text.replace(/нажми E/g, 'нажми кнопку с фонарём').replace(/\(E\)/g, '(кнопка с фонарём)') : text)
// The hand has no letters for these two signs, so they are drawn. The line of a root goes over everything under it.
const ROOT = '<svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M.6 12.6 2.7 11.2 5.2 18.8 9.6.7"/></svg>'
const PI = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M.8 3.6C2 1.7 3.4 2 5.6 2.3c2.4.4 4 .3 5.8-.8M4.3 2.4C4.2 5.4 3.6 8.5 1.9 11M8 2.6C7.6 5.6 7.2 8.6 8.1 10.2c.6 1 1.6.8 2.5 0"/></svg>'
const formulaOf = (value) => value.split(/(√\([^()]*\)|π)/).map((part, i) => {
  if (i % 2 === 0) return part
  const under = part.slice(2, -1), root = part !== 'π'
  const sign = Object.assign(document.createElement('span'), {
    className: root ? 'root' : 'pi', role: 'img', ariaLabel: root ? `корень из ${under}` : 'пи', innerHTML: root ? ROOT : PI,
  })
  sign.append(under)
  return sign
})
function pageOf(id, { title, text, formula, note }) {
  const page = document.createElement('article')
  for (const [tag, value, name] of [['h2', title], ['p', text], ['p', formula, 'formula'], ['p', note, 'note']]) {
    const line = Object.assign(document.createElement(tag), { className: name ?? '' })
    line.append(...formulaOf(tie(value)))
    page.append(line)
  }
  page.firstChild.after(sketchOf(id))
  return page
}

// The task of the place, its hints, and the notebook with the laws found so far.
export function createJournal({ replay, toggleLens }) {
  const pages = load()
  let area = 0, shown = 0, folded = false, waiting = null

  function render() {
    const { task, hints } = LESSONS[idOf(area)], which = shown ? `Подсказка ${shown} из ${hints.length}` : 'Подсказка'
    $('task').textContent = tie(task)
    $('clue').hidden = !shown || folded
    $('clueText').textContent = shown ? tie(sum(spoken(hints[shown - 1]))) : ''
    $('hint').firstChild.textContent = `${!shown || folded ? which : shown < hints.length ? `${which}, дальше` : 'Скрыть подсказку'} `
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
  function lessonOf(id) {
    const index = CHECKPOINTS.findIndex((c) => c.id === id)
    const page = pages[id] ? pageOf(id, pages[id]) : document.createElement('article')
    if (!pages[id]) page.append(Object.assign(document.createElement('p'), { textContent: tie(LESSONS[id].task) }))
    const label = index === area ? 'Начать эту задачу заново' : pages[id] ? 'Вернуться к этой задаче' : 'Начать с этой задачи'
    const go = Object.assign(document.createElement('button'), { textContent: label })
    go.onclick = () => { $('notebook').close(); replay(index) }
    page.append(go)
    page.dataset.id = id
    return page
  }
  function chapterOf({ chapter, title, lessons }) {
    const section = document.createElement('section')
    const done = lessons.filter((id) => pages[id]).length
    const state = !lessons.length ? 'ещё не построена' : `решено ${done} из ${lessons.length}`
    const heading = Object.assign(document.createElement('h2'), { textContent: tie(`${chapter}. ${title}`) })
    heading.append(Object.assign(document.createElement('span'), { textContent: state }))
    section.append(heading, ...lessons.map(lessonOf))
    return section
  }
  function openBook() {
    $('pages').replaceChildren(...ROUTE.map(chapterOf))
    $('source').textContent = BOOK.title
    $('source').href = BOOK.url
    $('later').textContent = tie(LATER)
    $('law').hidden = true
    waiting = null
    const notebook = $('notebook')
    notebook.showModal()
    // The title of the notebook stays over the pages.
    notebook.style.scrollPaddingTop = `${notebook.firstElementChild.offsetHeight + 8}px`
    const page = $('pages').querySelector(`[data-id=${idOf(area)}]`)
    // The first task of a chapter is shown together with the name of the chapter.
    const chapter = page?.previousElementSibling?.matches('h2') && page.parentElement
    ;(chapter || page)?.scrollIntoView()
  }
  const book = () => ($('notebook').open ? $('notebook').close() : openBook())
  const switchLens = () => $('lens').setAttribute('aria-pressed', String(toggleLens()))
  const closeLaw = () => { $('law').hidden = true }
  function openLaw(page) {
    $('lawPage').replaceChildren(page)
    $('law').hidden = false
    // Otherwise Enter would also press the button that was used last.
    $('lawClose').focus({ preventScroll: true })
  }

  $('hint').onclick = hint
  $('clueClose').onclick = fold
  $('book').onclick = book
  $('lens').onclick = switchLens
  $('lawClose').onclick = closeLaw
  $('notebookClose').onclick = () => $('notebook').close()
  addEventListener('click', (e) => { if (e.detail) e.target.closest('button')?.blur() })

  return {
    // The world waits while a law is being read.
    reading: () => !$('law').hidden || $('notebook').open,
    enter(index) {
      if (index !== area) [shown, folded] = [0, false]
      area = index
      document.body.dataset.task = idOf(index)
      render()
    },
    passed(sim) {
      const done = idOf(sim.checkpoint - 1), law = LESSONS[done].law?.(sim)
      if (law) {
        pages[done] = law
        try { localStorage.setItem(STORE, JSON.stringify(pages)) } catch { /* the notebook still works until the page is closed */ }
        waiting = { page: pageOf(done, law), calm: 0 }
      }
      this.enter(sim.checkpoint)
    },
    // To be called after every step of the world, `dt` seconds long.
    step({ grounded }, dt) {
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
