'use client'

import { useEffect, useRef, useState } from 'react'

/* Pinned horizontal scroll. On wide screens the block pins to the screen
   and its track slides sideways as you scroll down; the cards lean a
   little with the scroll speed, and a counter and progress bar show where
   you are. Tabbing to a card scrolls it into view. Phones, tablets and
   reduced motion keep the normal layout (the children's own grid). */
export default function HScroll({ children, count, label }: { children: React.ReactNode; count: number; label: string }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLElement>(null)
  const [on, setOn] = useState(false)
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px) and (orientation: landscape) and (prefers-reduced-motion: no-preference)')
    const sync = () => setOn(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const wrap = wrapRef.current
    const track = trackRef.current?.firstElementChild as HTMLElement | null
    if (!on || !wrap || !track) return

    let maxX = 0
    const size = () => {
      maxX = Math.max(0, track.scrollWidth - window.innerWidth)
      wrap.style.height = `${maxX + window.innerHeight}px`
    }
    const ro = new ResizeObserver(size)
    ro.observe(track)
    window.addEventListener('resize', size)
    size()

    let x = 0
    let lastX = 0
    let skew = 0
    let raf = 0
    let lastIdx = -1
    const tick = () => {
      const r = wrap.getBoundingClientRect()
      const span = Math.max(1, r.height - window.innerHeight)
      const p = Math.max(0, Math.min(1, -r.top / span))
      x = -p * maxX
      const v = x - lastX
      lastX = x
      skew += (Math.max(-6, Math.min(6, v * 0.15)) - skew) * 0.15
      track.style.transform = `translate3d(${x.toFixed(1)}px,0,0) skewX(${(-skew).toFixed(2)}deg)`
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`

      // Current card: the one nearest the middle of the screen.
      const mid = window.innerWidth / 2
      let best = 0
      let bestD = Infinity
      Array.from(track.children).forEach((c, i) => {
        const b = c.getBoundingClientRect()
        const d = Math.abs(b.left + b.width / 2 - mid)
        if (d < bestD) {
          bestD = d
          best = i
        }
      })
      if (best !== lastIdx) {
        lastIdx = best
        setIdx(best)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    // Keyboard: bring a focused card into view by scrolling the page.
    const onFocus = (e: FocusEvent) => {
      const el = Array.from(track.children).find(c => c.contains(e.target as Node)) as HTMLElement | undefined
      if (!el || maxX === 0) return
      const want = Math.max(0, Math.min(maxX, el.offsetLeft + el.offsetWidth / 2 - window.innerWidth / 2))
      const top = wrap.getBoundingClientRect().top + window.scrollY + (want / maxX) * (wrap.offsetHeight - window.innerHeight)
      const lenis = window.__lenis
      if (lenis) lenis.scrollTo(top, { immediate: true })
      else window.scrollTo(0, top)
    }
    track.addEventListener('focusin', onFocus)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('resize', size)
      track.removeEventListener('focusin', onFocus)
      track.style.transform = ''
      wrap.style.height = ''
    }
  }, [on])

  return (
    <div ref={wrapRef} className={`hs${on ? ' is-on' : ''}`}>
      <div className="hs-pin">
        {on && (
          <div className="hs-hud font-mono" aria-hidden="true">
            <span>
              {label} <b>{String(idx + 1).padStart(2, '0')}</b> / {String(count).padStart(2, '0')}
            </span>
            <span className="hs-hint">scroll ↓ to move →</span>
          </div>
        )}
        <div ref={trackRef} className="hs-track">
          {children}
        </div>
        {on && (
          <span className="hs-bar" aria-hidden="true">
            <i ref={barRef} />
          </span>
        )}
      </div>
    </div>
  )
}
