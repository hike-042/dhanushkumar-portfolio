'use client'

import { useEffect, useRef } from 'react'

/* Cursor image trail: moving the mouse across the zone drops a trail of
   photos behind the cursor; each one pops in, then sinks and fades.
   Mouse only (touch scrolls the page instead), skipped under reduced motion. */
export default function ImageTrail({ images, children }: { images: string[]; children: React.ReactNode }) {
  const zone = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const z = zone.current
    const l = layer.current
    if (!z || !l) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return

    // A small pool of <img> nodes reused round-robin.
    const POOL = 10
    const nodes = Array.from({ length: POOL }, () => {
      const img = document.createElement('img')
      img.className = 'trail-img'
      img.alt = ''
      img.decoding = 'async'
      l.appendChild(img)
      return img
    })
    let k = 0
    let n = 0
    let last: { x: number; y: number } | null = null
    let z0 = 1

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const r = z.getBoundingClientRect()
      const x = e.clientX - r.left
      const y = e.clientY - r.top
      if (last && Math.hypot(x - last.x, y - last.y) < 90) return
      last = { x, y }
      const img = nodes[k++ % POOL]
      img.src = images[n++ % images.length]
      img.style.zIndex = String(z0++)
      img.getAnimations().forEach(a => a.cancel())
      const tilt = (Math.random() - 0.5) * 16
      img.animate(
        [
          { transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(.4) rotate(${tilt}deg)`, opacity: 0 },
          { transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(1) rotate(${tilt / 2}deg)`, opacity: 1, offset: 0.18 },
          { transform: `translate(${x}px, ${y}px) translate(-50%, -50%) scale(1) rotate(${tilt / 2}deg)`, opacity: 1, offset: 0.6 },
          { transform: `translate(${x}px, ${y + 70}px) translate(-50%, -50%) scale(.82) rotate(${tilt}deg)`, opacity: 0 },
        ],
        { duration: 1300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' },
      )
    }
    const leave = () => { last = null }
    z.addEventListener('pointermove', move)
    z.addEventListener('pointerleave', leave)
    return () => {
      z.removeEventListener('pointermove', move)
      z.removeEventListener('pointerleave', leave)
      nodes.forEach(n => n.remove())
    }
  }, [images])

  return (
    <div ref={zone} className="trail-zone" data-cursor="Moments">
      <div ref={layer} className="trail-layer" aria-hidden="true" />
      <div className="trail-content">{children}</div>
    </div>
  )
}
