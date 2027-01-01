import { walkTo } from '../bot.js'
import { WHEEL } from '../wheel.js'

const at = (x) => (sim) => walkTo(sim, WHEEL.x + x)
export const hands = { toTool: at(WHEEL.force), toSecond: at(WHEEL.hour), toCord: at(WHEEL.cord) }
