'use client'

import { useEffect } from 'react'

/**
 * Adds `has-scrolled` to <html> once the visitor scrolls a little way past
 * the top of the hero. CSS uses it to bring in the floating phone pills.
 */
export default function ScrollFlag() {
  useEffect(() => {
    const root = document.documentElement
    const update = () => root.classList.toggle('has-scrolled', window.scrollY > window.innerHeight * 0.3)
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return null
}
