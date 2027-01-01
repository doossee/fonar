import { TASKS } from './tasks/index.js'
import { isSound, night, settings, winsAt } from './tasks/draw.js'

const STORE = 'lantern.nights'
const linesOf = ({ slate }) => (Array.isArray(slate) ? slate.filter((line) => typeof line?.sum === 'string' && Number.isFinite(line.value)) : [])
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)
// A setting outside of the present dial may come from an earlier range, one far outside from a damaged store.
const isSetting = ({ dial }, q, set) => set >= 0 && set <= Math.max(100, 2 * dial.to(q))
const isSecond = ({ second }, q, set) => (second ? settings({ dial: second }, q).includes(set) : set === undefined)

// Returns null if there is nothing in the store that can be read.
function load(store) {
  try {
    const saved = JSON.parse(store.getItem(STORE))
    if (saved?.v !== 1 || !Number.isInteger(saved.seed)) return null
    const part = (name) => [name, isObject(saved[name]) ? saved[name] : {}]
    return { v: 1, seed: saved.seed, ...Object.fromEntries(['used', 'tonight', 'pulled', 'past', 'won', 'seen', 'missed'].map(part)) }
  } catch {
    return null
  }
}

// Which night every place is in. A night keeps its numbers in the store, so a changed range never spoils one that has been seen.
// `store` is a localStorage or null; `freshSeed` is a whole number for whoever has no nights yet.
// Other tabs write to the same store, so it is read again before every change and every answer.
export function createNights(store, freshSeed) {
  let memory = { v: 1, seed: freshSeed, used: {}, tonight: {}, pulled: {}, past: {}, won: {}, seen: {}, missed: {} }, refused = false
  const mine = {}
  const now = () => (memory = (!refused && load(store)) || memory)
  const change = (alter) => {
    const state = now()
    alter(state)
    // Without a store, or with a full one, the nights live until the page is closed.
    try { store.setItem(STORE, JSON.stringify(state)) } catch { refused = true }
  }
  const usedAt = ({ used }, id) => (Number.isInteger(used[id]) && used[id] > 0 ? used[id] : 0)
  const missesOf = ({ missed }, id) => (Number.isInteger(missed[id]) && missed[id] > 0 ? missed[id] : 0)
  const wholeNight = (id, entry) => isObject(entry?.q) && isSound(TASKS[id], entry.q)
  const wholePull = (id, entry) => wholeNight(id, entry) && isSetting(TASKS[id], entry.q, entry.set)
    && isSecond(TASKS[id], entry.q, entry.second) && Number.isInteger(entry.night)
  // The outcome is worked out and not stored: it follows from the numbers and the setting.
  function pulledAt(id, entry) {
    if (!wholePull(id, entry)) return null
    const { q, set, second } = entry
    return { night: entry.night, q, set, ...(second !== undefined && { second }), outcome: TASKS[id].outcome(q, set, second) }
  }
  const wonAt = (state, id) => pulledAt(id, state.won[id])
  const isWon = (id) => wonAt(now(), id) !== null

  // The night of the place: `{ night, q }`, and `set`, `outcome` and a `second` setting too where the machine stands as it has won.
  function tonight(id) {
    const state = now(), won = wonAt(state, id), n = usedAt(state, id), waiting = state.tonight[id]
    if (won) return won
    if (waiting?.night === n && wholeNight(id, waiting)) return waiting
    const drawn = { night: n, q: night(TASKS[id], state.seed, n, state.pulled[id]?.q) }
    change(({ tonight }) => { tonight[id] = drawn })
    return drawn
  }
  // Whether these are still the numbers of tonight: another tab may have used them up.
  const stands = (id, q) => !isWon(id) && JSON.stringify(tonight(id).q) === JSON.stringify(q)
  // To be called at the cord, before the outcome is known: a reload cannot give the same night twice.
  function pull(id, set, second) {
    if (isWon(id)) return
    mine[id] = { ...tonight(id), set, second }
    change((state) => {
      state.pulled[id] = mine[id]
      state.used[id] = usedAt(state, id) + 1
      delete state.tonight[id]
    })
  }
  // Writes down how the night of the last pull has ended.
  function settle(id) {
    const pulled = mine[id]
    delete mine[id]
    if (!pulled) return
    change((state) => {
      const won = winsAt(TASKS[id], pulled.q, pulled.set, pulled.second)
      // Another tab may have settled this pull already: it is one miss.
      const isCounted = state.pulled[id]?.night === pulled.night && state.pulled[id].settled
      state[won ? 'won' : 'past'][id] = pulled
      if (!won && !isCounted) state.missed[id] = missesOf(state, id) + 1
      if (state.pulled[id]?.night === pulled.night) state.pulled[id] = { ...state.pulled[id], settled: true }
    })
  }
  // A solved place is begun anew, with other numbers.
  const again = (id) => change(({ won, missed }) => {
    delete won[id]
    delete missed[id]
  })
  // The whole way is begun anew, and every machine waits for a new calculation.
  const anew = () => change((state) => { Object.assign(state, { won: {}, missed: {} }) })
  // `misses` says how many nights have been lost at the place since it was begun.
  function past(id) {
    const state = now(), entry = state.past[id], lost = pulledAt(id, entry)
    return lost && { ...lost, slate: linesOf(entry), misses: missesOf(state, id) }
  }
  // The lines on the slate belong to the night for which they were written, and go with it to the lost ones.
  function jot(id, q, slate) {
    if (!stands(id, q)) return
    const waiting = { ...tonight(id), slate }
    change((state) => { state.tonight[id] = waiting })
  }
  const lines = (id) => linesOf(tonight(id))
  // What the notebook has to tell and nobody has read yet: 'page' of a place that is new, 'past' night, or null.
  function news(id) {
    if (isWon(id)) return null
    const seen = now().seen[id], lost = past(id)
    if (lost && !(seen >= lost.night)) return 'past'
    return seen === undefined ? 'page' : null
  }
  const isNewReader = () => Object.keys(now().seen).length === 0
  function read(id) {
    const last = past(id)?.night ?? -1
    change(({ seen }) => { seen[id] = last })
  }

  // A page that was closed while a machine was running: the night ends as the machine would have ended it.
  for (const id of Object.keys(TASKS)) {
    const left = now().pulled[id]
    if (!wholePull(id, left) || left.settled) continue
    mine[id] = left
    settle(id)
  }
  return { tonight, stands, pull, settle, again, anew, past, jot, lines, news, isNewReader, read, isWon }
}
// The numbers of a night are used up at the cord, before anybody knows the outcome.
export function noteEvent(nights, { tried: id, tasks }, event) {
  if (event === 'pulled') nights.pull(id, tasks[id].set, tasks[id].second)
  if (event === 'won' || event === 'missed') nights.settle(id)
}
// Whether another tab has written to the nights, by the event that the browser sends then.
export const touchesNights = ({ key }) => key === STORE || key === null
