let activeLockCount = 0
let savedScrollY = 0
let savedBodyPosition = ''
let savedBodyTop = ''
let savedBodyLeft = ''
let savedBodyRight = ''
let savedBodyWidth = ''

export function lockBodyScroll(): () => void {
  const { body } = document

  if (activeLockCount === 0) {
    const scrollY = window.scrollY
    savedScrollY = scrollY
    savedBodyPosition = body.style.position
    savedBodyTop = body.style.top
    savedBodyLeft = body.style.left
    savedBodyRight = body.style.right
    savedBodyWidth = body.style.width

    // Fix <body> in place without modifying <html> overflow so the scrollbar
    // track remains unchanged and the viewport width shifts by 0px.
    body.style.position = 'fixed'
    body.style.top = `-${scrollY}px`
    body.style.left = '0'
    body.style.right = '0'
    body.style.width = '100%'
  }

  activeLockCount += 1
  let released = false

  return () => {
    if (released) {
      return
    }
    released = true
    activeLockCount = Math.max(0, activeLockCount - 1)

    if (activeLockCount === 0) {
      body.style.position = savedBodyPosition
      body.style.top = savedBodyTop
      body.style.left = savedBodyLeft
      body.style.right = savedBodyRight
      body.style.width = savedBodyWidth
      window.scrollTo({ top: savedScrollY, behavior: 'instant' })
    }
  }
}
