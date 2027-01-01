// Tells by the classes `above` and `below` whether a box that scrolls has more there than can be seen.
// Returns a function for whoever changes what is in the box.
export function markEdges(box) {
  const mark = () => {
    box.classList.toggle('above', box.scrollTop > 2)
    box.classList.toggle('below', box.scrollHeight - box.clientHeight - box.scrollTop > 2)
  }
  box.addEventListener('scroll', mark, { passive: true })
  new ResizeObserver(mark).observe(box)
  return mark
}
