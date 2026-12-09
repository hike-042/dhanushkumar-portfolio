'use client'

import { useEffect, useRef, useState } from 'react'

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%'
const RADIUS = 170 // px around the pointer that letters react to
const PUSH = 34 // px the nearest letter moves

/* Name letters that shy away from the cursor: each letter is pushed
   directly away from the pointer, tilting a little, and springs back
   when it leaves. Opens with the same left-to-right scramble the hero
   used before. Mouse only; touch and reduced motion get still text. */
export default function RepelText({
  text,
  className,
  letterClassName,
  style,
  delay = 0,
}: {
  text: string
  className?: string
  letterClassName?: string
  style?: React.CSSProperties
  delay?: number
}) {
  const [display, setDisplay] = useState(text)
  const wrapRef = useRef<HTMLSpanElement>(null)

  // Intro scramble
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const total = 40
    let frame = 0
    let raf = 0
    const timer = window.setTimeout(() => {
      const tick = () => {
        setDisplay(
          text
            .split('')
            .map((c, i) => (c === ' ' || frame >= Math.floor((i / text.length) * total) ? c : CHARS[Math.floor(Math.random() * CHARS.length)]))
            .join(''),
        )
        frame++
        if (frame <= total) raf = requestAnimationFrame(tick)
        else setDisplay(text)
      }
      raf = requestAnimationFrame(tick)
    }, delay)
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [text, delay])

  // Repel
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const letters = Array.from(wrap.querySelectorAll<HTMLElement>('.rp-l'))
    const state = letters.map(() => ({ x: 0, y: 0, r: 0 }))
    const mouse = { x: -9999, y: -9999 }
    let raf = 0
    let running = false

    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
      if (running) return
      // Only wake up when the pointer is near the name.
      const b = wrap.getBoundingClientRect()
      const near = e.clientX > b.left - RADIUS && e.clientX < b.right + RADIUS && e.clientY > b.top - RADIUS && e.clientY < b.bottom + RADIUS
      if (near) {
        running = true
        raf = requestAnimationFrame(tick)
      }
    }
    const onLeave = () => {
      mouse.x = -9999
      mouse.y = -9999
    }

    const tick = () => {
      let moving = false
      let near = false
      letters.forEach((el, i) => {
        const s = state[i]
        // Measure the letter's resting centre (current offset removed).
        const r = el.getBoundingClientRect()
        const cx = r.left + r.width / 2 - s.x
        const cy = r.top + r.height / 2 - s.y
        const dx = cx - mouse.x
        const dy = cy - mouse.y
        const d = Math.hypot(dx, dy)
        let tx = 0
        let ty = 0
        let tr = 0
        if (d < RADIUS) {
          near = true
          const f = Math.pow(1 - d / RADIUS, 2)
          const ux = d > 0.001 ? dx / d : 0
          const uy = d > 0.001 ? dy / d : -1
          tx = ux * PUSH * f
          ty = uy * PUSH * f
          tr = ux * 14 * f
        }
        s.x += (tx - s.x) * 0.16
        s.y += (ty - s.y) * 0.16
        s.r += (tr - s.r) * 0.16
        if (Math.abs(tx - s.x) > 0.05 || Math.abs(ty - s.y) > 0.05 || Math.abs(s.x) > 0.05 || Math.abs(s.y) > 0.05) moving = true
        el.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) rotate(${s.r.toFixed(2)}deg)`
        el.classList.toggle('is-near', d < RADIUS * 0.45)
      })
      if (moving || near) raf = requestAnimationFrame(tick)
      else running = false
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      letters.forEach(el => (el.style.transform = ''))
    }
  }, [])

  return (
    <span ref={wrapRef} className={`rp ${className ?? ''}`.trim()} style={style}>
      {display.split('').map((c, i) => (
        <span key={i} className={`rp-l ${letterClassName ?? ''}`.trim()} aria-hidden="true">
          {c === ' ' ? ' ' : c}
        </span>
      ))}
    </span>
  )
}
