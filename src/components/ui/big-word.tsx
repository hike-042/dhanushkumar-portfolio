'use client'

import { useEffect, useRef } from 'react'

/* Kinetic outline word: a huge outlined word sits behind a section's heading
   and slides sideways as the section scrolls past. Decorative only. */
export default function BigWord({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    const section = el?.parentElement
    if (!el || !section) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    let on = false
    const update = () => {
      raf = 0
      const r = section.getBoundingClientRect()
      const vh = window.innerHeight
      // 0 as the section top enters at the bottom, 1 once its top is a screen above.
      const p = Math.max(0, Math.min(1, (vh - r.top) / (vh * 1.6)))
      el.style.transform = `translate3d(${(12 - p * 42).toFixed(2)}%, 0, 0)`
    }
    const onScroll = () => { if (on && !raf) raf = requestAnimationFrame(update) }
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) onScroll() }, { rootMargin: '20% 0px' })
    io.observe(section)
    window.addEventListener('scroll', onScroll, { passive: true })
    update()
    return () => {
      io.disconnect()
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <span ref={ref} className="bw font-fraunces" aria-hidden="true">
      {text}
    </span>
  )
}
