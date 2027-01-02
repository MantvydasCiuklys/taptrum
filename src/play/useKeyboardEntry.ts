import {useLayoutEffect, useRef} from 'react'

// The on-screen keyboard can shrink the visible viewport after the
// browser has already focused the field. Only follow focus and resizes,
// so the player can still scroll back to study a drawing while typing.
export function useKeyboardEntry<T extends HTMLInputElement | HTMLTextAreaElement>(visible: boolean) {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const field = ref.current
    if (!visible || !field) return
    const viewport = window.visualViewport ?? window
    let frame = 0
    function reveal() {
      if (!field || document.activeElement !== field) return
      const height = window.visualViewport?.height ?? window.innerHeight
      const submit = field.form?.querySelector<HTMLButtonElement>('button[type="submit"], button:not([type])')
      const button = submit?.getBoundingClientRect()
      const box = field.getBoundingClientRect()
      if (button && button.bottom >= box.bottom && button.bottom - box.top <= height - 16) {
        submit?.scrollIntoView({block:'nearest'})
      }
      field.scrollIntoView({block:'nearest'})
    }
    function follow() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(reveal)
    }
    field.addEventListener('focus', follow)
    viewport.addEventListener('resize', follow)
    return () => {
      cancelAnimationFrame(frame)
      field.removeEventListener('focus', follow)
      viewport.removeEventListener('resize', follow)
    }
  }, [visible])
  return ref
}
