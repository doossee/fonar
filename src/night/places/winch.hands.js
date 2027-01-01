import { walkTo } from '../bot.js'
import { WINCH } from '../winch.js'

export const hands = {
  toTool: (sim) => walkTo(sim, WINCH.x + WINCH.crank),
  toCord: (sim) => walkTo(sim, WINCH.x + WINCH.cord),
}
