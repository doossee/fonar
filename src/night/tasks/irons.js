// A row of irons that are hung on one by one. Doubled masses give every even number from 0 to 126 kg in just one way.
export const IRONS = [2, 4, 8, 16, 32, 64]
export const ironDial = { tool: 'irons', from: 0, to: () => 126, step: 2, unit: { kg: 1 } }
// Which irons make up a setting.
export const hung = (set) => IRONS.filter((iron) => set & iron)
