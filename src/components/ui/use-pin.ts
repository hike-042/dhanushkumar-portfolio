'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { useMotionValue, useScroll } from 'framer-motion'

const NAV = 72

/**
 * Content-sized scroll pin. The sticky element is only as tall as its content
 * and sticks at the vertical centre of the screen, so a pinned section leaves
 * no empty screen-height band above or below it, on a phone or a tall screen.
 *
 * The pin holds for min(screen height × perVh, max) pixels of scrolling.
 * `lead` (0..1) starts progress before the pin locks, while the block is
 * still rising into view, as a share of the screen height.
 */
export function usePin(
  sectionRef: RefObject<HTMLElement | null>,
  pinRef: RefObject<HTMLElement | null>,
  { perVh, max, lead = 0, enabled = true }: { perVh: number; max: number; lead?: number; enabled?: boolean },
) {
  const { scrollY } = useScroll()
  const progress = useMotionValue(enabled ? 0 : 1)
  const geo = useRef({ top: NAV, dist: 1, lead: 0 })

  useEffect(() => {
    if (!enabled) {
      progress.set(1)
      return
    }
    const section = sectionRef.current
    const pin = pinRef.current
    if (!section || !pin) return

    const layout = () => {
      const vh = window.innerHeight
      const h = pin.offsetHeight
      const top = Math.max(NAV, Math.round((vh - h) / 2))
      const dist = Math.max(1, Math.round(Math.min(vh * perVh, max)))
      geo.current = { top, dist, lead: Math.round(vh * lead) }
      section.style.setProperty('--pin-top', `${top}px`)
      section.style.height = `${h + dist}px`
      measure()
    }
    const measure = () => {
      const { top, dist, lead: ld } = geo.current
      const r = section.getBoundingClientRect()
      progress.set(Math.max(0, Math.min(1, (top + ld - r.top) / (dist + ld))))
    }

    layout()
    const unsub = scrollY.on('change', measure)
    const ro = new ResizeObserver(layout)
    ro.observe(pin)
    window.addEventListener('resize', layout)
    return () => {
      unsub()
      ro.disconnect()
      window.removeEventListener('resize', layout)
      section.style.height = ''
    }
  }, [enabled, lead, max, perVh, progress, scrollY, sectionRef, pinRef])

  /** Page scroll position at which progress equals p. */
  const scrollFor = (p: number) => {
    const section = sectionRef.current
    if (!section) return 0
    const { top, dist, lead: ld } = geo.current
    const docTop = section.getBoundingClientRect().top + window.scrollY
    return docTop - top - ld + p * (dist + ld)
  }

  return { progress, scrollFor }
}
