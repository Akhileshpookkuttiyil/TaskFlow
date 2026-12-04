let activeLockCount = 0
let savedHtmlOverflow = ''
let savedBodyOverflow = ''
let savedBodyPaddingRight = ''

export function lockBodyScroll(): () => void {
  const { body, documentElement } = document

  if (activeLockCount === 0) {
    const scrollbarWidth = window.innerWidth - documentElement.clientWidth
    savedHtmlOverflow = documentElement.style.overflow
    savedBodyOverflow = body.style.overflow
    savedBodyPaddingRight = body.style.paddingRight

    documentElement.style.overflow = 'hidden'
    body.style.overflow = 'hidden'

    if (scrollbarWidth > 0) {
      const computedPaddingRight = Number.parseFloat(
        window.getComputedStyle(body).paddingRight || '0',
      )
      body.style.paddingRight = `${computedPaddingRight + scrollbarWidth}px`
    }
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
      documentElement.style.overflow = savedHtmlOverflow
      body.style.overflow = savedBodyOverflow
      body.style.paddingRight = savedBodyPaddingRight
    }
  }
}
