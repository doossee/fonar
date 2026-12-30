// Takes the place of the script tag of the game in the built page. Brings the game in parts, so that the lantern
// on the page can burn the brighter the more of the game has come.
{
  // After so many milliseconds without a new part the player is told that something is wrong.
  const LATE = 15000
  const OFFLINE = 'Игра не загружается.\nПроверь интернет.'
  const TOO_OLD = 'Этому браузеру игра не\u00a0по\u00a0силам.\nОбнови его или открой игру на\u00a0другом\u00a0устройстве.'
  const { game, size } = document.currentScript.dataset
  const lantern = document.querySelector('#wait svg'), trouble = document.getElementById('trouble')
  // The words have to be ready to be drawn when nothing more comes.
  document.fonts.load('500 18px Piazzolla', 'И.').catch(() => {})

  const say = (text) => {
    trouble.hidden = !text
    trouble.firstElementChild.textContent = text
  }
  // The words go away again if the part comes after all.
  async function patiently(part) {
    const late = setTimeout(say, LATE, OFFLINE)
    try {
      return await part
    } finally {
      clearTimeout(late)
      say('')
    }
  }
  async function bring() {
    const answer = await patiently(fetch(game))
    if (!answer.ok) throw new Error(`${game}: ${answer.status}`)
    const reader = answer.body.getReader(), parts = []
    let come = 0
    for (;;) {
      const { done, value } = await patiently(reader.read())
      if (done) return new Blob(parts, { type: 'text/javascript' })
      parts.push(value)
      come += value.length
      lantern.style.setProperty('--come', come / size)
      lantern.setAttribute('aria-valuenow', Math.round((come / size) * 100))
    }
  }
  // The game starts from the parts that are here already, so that the browser cannot ask for the same file once more.
  async function start(parts) {
    const url = URL.createObjectURL(parts)
    try {
      await import(url)
    } catch (error) {
      console.error(error)
      say(TOO_OLD)
    }
    URL.revokeObjectURL(url)
  }
  bring().then(start, () => say(OFFLINE))
}
