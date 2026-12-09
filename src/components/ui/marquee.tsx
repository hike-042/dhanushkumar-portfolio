'use client'

import { useEffect, useRef } from 'react'

const ITEMS = [
  'AI Automation', 'Workflow Automation', 'AI Agents', 'Python',
  'Process Automation (RPA)', 'Machine Learning', 'NLP', 'n8n / Zapier',
  'Talent Acquisition', 'JD Analysis', 'Stakeholder Management',
  'Quality Management', 'Team Leadership', 'Public Speaking', 'Corporate Relations',
]

const SEP = '·'

// Tripled so the loop is seamless when wrapped at one third.
const row1 = [...ITEMS, ...ITEMS, ...ITEMS]
const row2 = [...[...ITEMS].reverse(), ...[...ITEMS].reverse(), ...[...ITEMS].reverse()]

/* Velocity marquee: the rows drift on their own, speed up with scroll
   speed, flip direction when you scroll back up, and lean (skew) with the
   speed. Hover slows them right down. */
export default function Marquee() {
  const r1 = useRef<HTMLDivElement>(null)
  const r2 = useRef<HTMLDivElement>(null)
  const hover = useRef(false)

  useEffect(() => {
    const a = r1.current
    const b = r2.current
    if (!a || !b) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let x1 = 0
    let x2 = 0
    let dir = 1
    let boost = 0
    let lastY = window.scrollY
    let last = performance.now()
    let slow = 1
    let raf = 0

    const wrap = (x: number, w: number) => {
      const t = w / 3
      if (t <= 0) return x
      return ((x % t) - t) % t
    }

    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000
      last = now
      const y = window.scrollY
      const dy = y - lastY
      lastY = y
      if (dy !== 0) dir = dy > 0 ? 1 : -1
      boost += (Math.min(Math.abs(dy) / Math.max(dt, 0.001), 4000) - boost) * 0.1
      slow += ((hover.current ? 0.15 : 1) - slow) * 0.08

      const base = reduced ? 0 : 40 // px per second
      const v = (base + boost * 0.35) * dir * slow
      x1 = wrap(x1 - v * dt, a.scrollWidth)
      x2 = wrap(x2 + v * 0.85 * dt, b.scrollWidth)
      const skew = reduced ? 0 : Math.max(-8, Math.min(8, (boost / 400) * dir))
      a.style.transform = `translate3d(${x1}px,0,0) skewX(${-skew}deg)`
      b.style.transform = `translate3d(${x2}px,0,0) skewX(${skew}deg)`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div
      className="mq"
      onMouseEnter={() => (hover.current = true)}
      onMouseLeave={() => (hover.current = false)}
      aria-label="Skills"
    >
      <div ref={r1} className="mq-row">
        {row1.map((item, i) => (
          <span key={i} className="mq-item" aria-hidden={i >= ITEMS.length || undefined}>
            <span className="mq-a">{item}</span>
            <span className="mq-sep">{SEP}</span>
          </span>
        ))}
      </div>
      <div ref={r2} className="mq-row is-b" aria-hidden="true">
        {row2.map((item, i) => (
          <span key={i} className="mq-item">
            <span className={i % 4 === 0 ? 'mq-b is-hot' : 'mq-b'}>{item}</span>
            <span className="mq-sep is-dim">{SEP}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
