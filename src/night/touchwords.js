// The texts name the key E. A phone has no keys, there the button with the lantern does the same.
const ALONE = '(?<![\\p{L}\\d])E(?![\\p{L}\\d])'
const WAYS = [[`(нажми|нажимай) ${ALONE}`, '$1 кнопку с фонарём'], [`(ещё) раз ${ALONE}`, '$1 одно нажатие'], [ALONE, 'кнопка с фонарём']]
  .map(([from, to]) => [new RegExp(from, 'giu'), to])
export const forTouch = (text) => WAYS.reduce((words, [from, to]) => words.replace(from, to), text)
