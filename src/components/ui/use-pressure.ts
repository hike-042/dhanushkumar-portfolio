'use client'

import { useEffect, type RefObject } from 'react'

const MIN = 300
const MAX = 800
const RADIUS = 220

/* Variable-weight "text pressure": letters (.pr-l) thicken as the cursor
   comes near and thin out as it leaves, using the variable font's weight axis.
   On touch screens a weight wave runs through the line when it scrolls in,
   and again on tap. Skipped under reduced motion. */
export function usePressure(ref: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const root = ref.current
    if (!root || !enabled) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const letters = Array.from(root.querySelectorAll<HTMLElement>('.pr-l'))
    if (!letters.length) return
    const cur = letters.map(() => 400)
    const set = (i: number, w: number) => {
      if (Math.abs(cur[i] - w) < 0.5) return
      cur[i] = w
      letters[i].style.fontVariationSettings = `'wght' ${w.toFixed(0)}`
    }

    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    let raf = 0
    let mouse: { x: number; y: number } | null = null

    if (fine) {
      const tick = () => {
        raf = 0
        let moving = false
        letters.forEach((el, i) => {
          let target = 400
          if (mouse) {
            const r = el.getBoundingClientRect()
            const d = Math.hypot(mouse.x - (r.left + r.width / 2), mouse.y - (r.top + r.height / 2))
            const f = Math.max(0, 1 - d / RADIUS)
            target = MIN + (MAX - MIN) * (0.2 + 0.8 * f * f * (3 - 2 * f))
          }
          const next = cur[i] + (target - cur[i]) * 0.18
          if (Math.abs(next - target) > 1) moving = true
          set(i, Math.abs(next - target) > 1 ? next : target)
        })
        if (moving) raf = requestAnimationFrame(tick)
      }
      const kick = () => { if (!raf) raf = requestAnimationFrame(tick) }
      const move = (e: PointerEvent) => {
        const r = root.getBoundingClientRect()
        const near = e.clientX > r.left - RADIUS && e.clientX < r.right + RADIUS && e.clientY > r.top - RADIUS && e.clientY < r.bottom + RADIUS
        mouse = near ? { x: e.clientX, y: e.clientY } : null
        if (near || cur.some(w => w !== 400)) kick()
      }
      window.addEventListener('pointermove', move, { passive: true })
      return () => {
        window.removeEventListener('pointermove', move)
        cancelAnimationFrame(raf)
      }
    }

    // Touch: a wave of weight sweeps across the letters.
    const wave = () => {
      cancelAnimationFrame(raf)
      const t0 = performance.now()
      const span = letters.length + 8
      const step = (now: number) => {
        const head = ((now - t0) / 1400) * span - 4
        letters.forEach((_, i) => {
          const f = Math.max(0, 1 - Math.abs(i - head) / 4)
          set(i, 400 + (MAX - 400) * f * f * (3 - 2 * f))
        })
        if (head < span) raf = requestAnimationFrame(step)
        else letters.forEach((_, i) => set(i, 400))
      }
      raf = requestAnimationFrame(step)
    }
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { window.setTimeout(wave, 500); io.disconnect() } }, { threshold: 0.6 })
    io.observe(root)
    root.addEventListener('click', wave)
    return () => {
      io.disconnect()
      root.removeEventListener('click', wave)
      cancelAnimationFrame(raf)
    }
  }, [ref, enabled])
}
