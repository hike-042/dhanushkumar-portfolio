'use client'

import { useEffect, useRef, useState } from 'react'
import useDeviceProfile from './use-device-profile'

/* Contextual cursor.
   - A dot that sits on the pointer and a ring that chases it, stretching in
     the direction of travel the faster you move.
   - Over something you can act on, the ring becomes a labelled disc that
     says what happens: View, Open, Drag, Read, Copy…
   - Small controls (arrows, icons) are "sticky": the ring snaps around them
     and the control itself leans toward the pointer (magnetic). */

const INTERACTIVE = '[data-cursor], a, button, [role="button"], [role="tab"], input, textarea, select, label'
const MAGNETIC = '[data-magnetic], .cf-arrow, .pj-link, .wr-all, .wr-arrow, .ft-link, .ft-top'

function labelFor(el: Element): string {
  const explicit = el.closest('[data-cursor]')?.getAttribute('data-cursor')
  if (explicit) return explicit
  if (el.closest('.cf-stage, .scrap')) return 'Drag'
  if (el.closest('.wr-row')) return 'Read'
  const a = el.closest('a')
  if (a) {
    const href = a.getAttribute('href') ?? ''
    if (href.startsWith('mailto:')) return 'Write'
    if (a.target === '_blank') return 'Open'
  }
  return ''
}

type Mode = 'idle' | 'hover' | 'label' | 'stick' | 'text'

export default function CursorGlow() {
  const { isTouch, prefersReducedMotion } = useDeviceProfile()
  const ringRef = useRef<HTMLDivElement>(null)
  const shapeRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<Mode>('idle')
  const [label, setLabel] = useState('')
  const [down, setDown] = useState(false)
  const [hidden, setHidden] = useState(true)
  const [ghost, setGhost] = useState(false)

  useEffect(() => {
    if (isTouch || prefersReducedMotion) return
    const ring = ringRef.current
    const shape = shapeRef.current
    const dot = dotRef.current
    if (!ring || !shape || !dot) return

    const mouse = { x: -200, y: -200 }
    const pos = { x: -200, y: -200 }
    let stick: { x: number; y: number; size: number } | null = null
    let magnet: HTMLElement | null = null
    let raf = 0

    const releaseMagnet = () => {
      if (!magnet) return
      magnet.style.translate = ''
      magnet.classList.remove('is-magnet')
      magnet = null
    }

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
      setHidden(false)

      const target = e.target as Element | null
      if (!target || !target.closest) return

      // Magnetic / sticky controls
      const m = target.closest<HTMLElement>(MAGNETIC)
      if (m !== magnet) releaseMagnet()
      stick = null
      if (m) {
        magnet = m
        m.classList.add('is-magnet')
        const prev = m.style.translate
        m.style.translate = ''
        const r = m.getBoundingClientRect()
        m.style.translate = prev
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        const dx = e.clientX - cx
        const dy = e.clientY - cy
        const pull = Math.max(r.width, r.height) <= 72 ? 0.35 : 0.18
        m.style.translate = `${(dx * pull).toFixed(1)}px ${(dy * pull).toFixed(1)}px`
        if (Math.max(r.width, r.height) <= 72) {
          stick = { x: cx + dx * pull, y: cy + dy * pull, size: Math.max(r.width, r.height) + 14 }
        }
      }

      if (stick) {
        setMode('stick')
        setLabel('')
        return
      }
      if (target.closest('input, textarea, [contenteditable="true"]')) {
        setMode('text')
        setLabel('')
        return
      }
      const l = labelFor(target)
      // Over photos the disc turns see-through so the image effect stays visible.
      setGhost(!!target.closest('.cf-stage, .scrap'))
      if (l) {
        setMode('label')
        setLabel(l)
      } else if (target.closest(INTERACTIVE)) {
        setMode('hover')
        setLabel('')
      } else {
        setMode('idle')
        setLabel('')
      }
    }

    const onLeave = () => {
      setHidden(true)
      releaseMagnet()
    }
    const onDown = () => setDown(true)
    const onUp = () => setDown(false)

    const tick = () => {
      const tx = stick ? stick.x : mouse.x
      const ty = stick ? stick.y : mouse.y
      const k = stick ? 0.3 : 0.17
      const vx = tx - pos.x
      const vy = ty - pos.y
      pos.x += vx * k
      pos.y += vy * k

      ring.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`
      dot.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`

      // Stretch along the direction of travel, only for the plain ring.
      const speed = Math.min(Math.hypot(vx, vy), 120)
      const free = !stick && ring.dataset.mode !== 'label'
      const s = free ? speed / 240 : 0
      const ang = Math.atan2(vy, vx) * (180 / Math.PI)
      shape.style.transform = `rotate(${ang}deg) scale(${1 + s}, ${1 - s * 0.6})`

      if (stick) {
        ring.style.setProperty('--size', `${stick.size}px`)
      } else {
        ring.style.removeProperty('--size')
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    window.addEventListener('mousemove', onMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', onLeave)
    window.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    window.addEventListener('blur', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      releaseMagnet()
      window.removeEventListener('mousemove', onMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
      window.removeEventListener('blur', onLeave)
    }
  }, [isTouch, prefersReducedMotion])

  if (isTouch || prefersReducedMotion) return null

  return (
    <div className={`cursor-root${hidden ? ' is-hidden' : ''}`} aria-hidden="true">
      <div ref={ringRef} className={`cur-ring${down ? ' is-down' : ''}${ghost ? ' is-ghost' : ''}`} data-mode={mode}>
        <div ref={shapeRef} className="cur-shape" />
        <span key={label} className="cur-label font-mono">
          {label}
        </span>
      </div>
      <div ref={dotRef} className="cur-dot" data-mode={mode} />
    </div>
  )
}
