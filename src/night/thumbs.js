const middle = (button) => {
  const { left, width } = button.getBoundingClientRect()
  return left + width / 2
}

// The buttons on a touch screen. Every finger holds its own one, so that the hero can walk, jump and use the lantern at once.
export function bindThumbs({ press, release }) {
  const buttons = [...document.querySelectorAll('[data-action]')], fingers = new Map()
  const arrows = ['left', 'right'].map((side) => buttons.find((b) => b.dataset.action === side))
  function lift(finger) {
    const button = fingers.get(finger)
    if (!button) return
    fingers.delete(finger)
    button.classList.remove('down')
    release(button.dataset.action)
  }
  function put(finger, button) {
    lift(finger)
    fingers.set(finger, button)
    button.classList.add('down')
    press(button.dataset.action)
  }
  for (const b of buttons) {
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); put(e.pointerId, b) })
    for (const end of ['pointerup', 'pointercancel']) b.addEventListener(end, (e) => lift(e.pointerId))
  }
  // A thumb rolls from one arrow to the other without leaving the screen.
  for (const b of arrows) b.addEventListener('pointermove', ({ pointerId, clientX }) => {
    if (!fingers.has(pointerId)) return
    const [left, right] = arrows, near = clientX < (middle(left) + middle(right)) / 2 ? left : right
    if (near !== fingers.get(pointerId)) put(pointerId, near)
  })
  // A browser makes no click out of a tap while another finger, such as the thumb on an arrow, stays on the screen.
  addEventListener('touchend', (e) => {
    const button = e.target.closest?.('button:not([data-action])'), { clientX, clientY } = e.changedTouches[0]
    if (!button || !e.touches.length || !button.contains(document.elementFromPoint(clientX, clientY))) return
    e.preventDefault()
    button.click()
  }, { passive: false })
}
