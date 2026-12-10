'use client'

import { useEffect } from 'react'

const SEL = '.pj-card, .xp-card'
const MAX = 5 // degrees

/* 3D card tilt: project and experience cards lean toward the cursor and lift
   a little, on top of the existing cursor spotlight. Mouse only. */
export default function Tilt() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return
    let card: HTMLElement | null = null
    let raf = 0
    let pos = { x: 0, y: 0 }
    const apply = () => {
      raf = 0
      if (!card) return
      const r = card.getBoundingClientRect()
      const px = (pos.x - r.left) / r.width - 0.5
      const py = (pos.y - r.top) / r.height - 0.5
      card.style.setProperty('--ry', `${(px * MAX * 2).toFixed(2)}deg`)
      card.style.setProperty('--rx', `${(-py * MAX * 2).toFixed(2)}deg`)
    }
    const release = (el: HTMLElement) => {
      el.removeAttribute('data-tilt')
      el.style.removeProperty('--rx')
      el.style.removeProperty('--ry')
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const hit = (e.target as Element | null)?.closest<HTMLElement>(SEL) ?? null
      if (hit !== card) {
        if (card) release(card)
        card = hit
        card?.setAttribute('data-tilt', '')
      }
      pos = { x: e.clientX, y: e.clientY }
      if (card && !raf) raf = requestAnimationFrame(apply)
    }
    const out = () => { if (card) release(card); card = null }
    document.addEventListener('pointermove', move, { passive: true, capture: true })
    document.documentElement.addEventListener('pointerleave', out)
    return () => {
      document.removeEventListener('pointermove', move, { capture: true })
      document.documentElement.removeEventListener('pointerleave', out)
      cancelAnimationFrame(raf)
      if (card) release(card)
    }
  }, [])
  return null
}
