'use client'

import { useEffect, useRef, type RefObject } from 'react'
import type { MotionValue } from 'framer-motion'
import type * as MatterNS from 'matter-js'

const SKILLS: { t: string; hot?: boolean }[] = [
  { t: 'AI agents', hot: true },
  { t: 'n8n' },
  { t: 'Python' },
  { t: 'Talent acquisition', hot: true },
  { t: 'Zapier' },
  { t: 'Boolean search' },
  { t: 'LLMs' },
  { t: 'ATS' },
  { t: 'MBA · HR' },
  { t: 'BE · CSE' },
  { t: 'Workflows', hot: true },
  { t: 'Sourcing' },
  { t: 'Next.js' },
  { t: 'People first' },
]
const MOBILE_COUNT = 7

/* Physics pit: once the footer is uncovered, skill pills drop in, bounce and
   pile up on top of the giant name. Grab one to throw it; on a phone, tilting
   the screen tips the pile. Decorative, so it is hidden from screen readers. */
export default function SkillPit({ hostRef, wordRef, progress }: {
  hostRef: RefObject<HTMLElement | null>
  wordRef: RefObject<HTMLElement | null>
  progress: MotionValue<number>
}) {
  const layerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const host = hostRef.current
    const word = wordRef.current
    const layer = layerRef.current
    if (!host || !word || !layer) return

    let disposed = false
    let cleanup = () => {}

    import('matter-js').then(mod => {
      if (disposed) return
      const Matter = ((mod as unknown as { default?: typeof MatterNS }).default ?? mod) as typeof MatterNS
      const { Engine, Bodies, Body, Composite, Constraint } = Matter

      const engine = Engine.create({ enableSleeping: true })
      engine.gravity.y = 1.1
      const pills = Array.from(layer.querySelectorAll<HTMLElement>('.pit-pill'))
      const count = window.innerWidth < 640 ? MOBILE_COUNT : pills.length
      pills.forEach((el, i) => { el.style.display = i < count ? '' : 'none' })
      const bodies: (MatterNS.Body | null)[] = pills.map(() => null)
      let statics: MatterNS.Body[] = []

      // Floor = the tops of the letters themselves, plus the rule under the name.
      const buildStatics = () => {
        Composite.remove(engine.world, statics)
        const hr = host.getBoundingClientRect()
        const W = hr.width
        const H = hr.height
        const t = 200
        statics = [
          Bodies.rectangle(-t / 2, H / 2 - 2000, t, H + 4000, { isStatic: true }),
          Bodies.rectangle(W + t / 2, H / 2 - 2000, t, H + 4000, { isStatic: true }),
        ]
        // Measure against the footer's resting layout: the inner block slides
        // in and each letter rises, so subtract those transforms out.
        const inner = word.parentElement as HTMLElement
        const shift = inner.getBoundingClientRect().top - hr.top - inner.offsetTop
        const y0 = hr.top + shift
        const rule = inner.querySelector<HTMLElement>('.ft-bottom')
        const floorY = rule ? rule.getBoundingClientRect().top - y0 : H - 40
        statics.push(Bodies.rectangle(W / 2, floorY + t / 2, W * 2, t, { isStatic: true }))
        // Ink box of each letter from canvas text metrics, so pills rest on the real tops.
        const ctx = document.createElement('canvas').getContext('2d')
        for (const ch of word.querySelectorAll<HTMLElement>('.ft-ch')) {
          // The mask around each letter is not transformed; the letter sits at its top-left padding edge.
          const mask = ch.parentElement as HTMLElement
          const mr = mask.getBoundingClientRect()
          const cs = getComputedStyle(ch)
          const r = { top: mr.top, left: mr.left + parseFloat(getComputedStyle(mask).paddingLeft), height: ch.offsetHeight, width: ch.offsetWidth }
          if (!ctx || r.width < 2) continue
          ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
          const m = ctx.measureText(ch.textContent ?? '')
          const fA = m.fontBoundingBoxAscent ?? parseFloat(cs.fontSize) * 0.9
          const fD = m.fontBoundingBoxDescent ?? parseFloat(cs.fontSize) * 0.25
          const baseline = r.top + (r.height - (fA + fD)) / 2 + fA - y0
          const top = baseline - m.actualBoundingBoxAscent
          const left = r.left - hr.left - m.actualBoundingBoxLeft
          const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
          const h = Math.max(4, floorY - top)
          if (w < 2) continue
          statics.push(Bodies.rectangle(left + w / 2, top + h / 2, w * 0.92, h, { isStatic: true, chamfer: { radius: Math.min(14, w / 4, h / 3) } }))
        }
        Composite.add(engine.world, statics)
        // Keep any pill that ended up outside after a resize inside the box.
        bodies.forEach(b => {
          if (!b) return
          if (b.position.x < 0 || b.position.x > W || b.position.y > floorY) Body.setPosition(b, { x: W / 2, y: 40 })
          Matter.Sleeping.set(b, false)
        })
      }

      let spawned = false
      const timers: number[] = []
      const spawn = () => {
        spawned = true
        buildStatics()
        const W = host.getBoundingClientRect().width
        for (let i = 0; i < count; i++) {
          timers.push(window.setTimeout(() => {
            const el = pills[i]
            el.classList.add('is-in')
            const w = el.offsetWidth
            const h = el.offsetHeight
            const x = Math.min(W - w / 2 - 8, Math.max(w / 2 + 8, W * (0.15 + Math.random() * 0.7)))
            const b = Bodies.rectangle(x, -h - Math.random() * 120, w, h, {
              chamfer: { radius: h / 2 },
              restitution: 0.45,
              friction: 0.25,
              frictionAir: 0.012,
              density: 0.002,
              angle: (Math.random() - 0.5) * 0.8,
            })
            bodies[i] = b
            Composite.add(engine.world, b)
            el.style.transform = `translate3d(${x - w / 2}px, ${b.position.y - h / 2}px, 0)`
          }, i * 110))
        }
      }

      // Drag and throw: a spring from the pointer to the grabbed point.
      let grab: { c: MatterNS.Constraint; id: number; i: number; x0: number; y0: number; t0: number } | null = null
      const local = (e: PointerEvent) => {
        const hr = host.getBoundingClientRect()
        return { x: e.clientX - hr.left, y: e.clientY - hr.top }
      }
      const down = (e: PointerEvent) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>('.pit-pill')
        const i = el ? pills.indexOf(el) : -1
        const b = i >= 0 ? bodies[i] : null
        if (!b || grab) return
        e.preventDefault()
        el!.setPointerCapture(e.pointerId)
        el!.classList.add('is-held')
        const p = local(e)
        const off = Matter.Vector.rotate({ x: p.x - b.position.x, y: p.y - b.position.y }, -b.angle)
        const c = Constraint.create({ pointA: p, bodyB: b, pointB: off, stiffness: 0.12, damping: 0.08, length: 0 })
        Composite.add(engine.world, c)
        Matter.Sleeping.set(b, false)
        grab = { c, id: e.pointerId, i, x0: e.clientX, y0: e.clientY, t0: performance.now() }
      }
      const move = (e: PointerEvent) => {
        if (!grab || e.pointerId !== grab.id) return
        grab.c.pointA = local(e)
      }
      const up = (e: PointerEvent) => {
        if (!grab || e.pointerId !== grab.id) return
        const b = bodies[grab.i]!
        const quick = performance.now() - grab.t0 < 220 && Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) < 8
        Composite.remove(engine.world, grab.c)
        pills[grab.i].classList.remove('is-held')
        // A tap gives the pill a hop instead.
        if (quick) Body.setVelocity(b, { x: (Math.random() - 0.5) * 8, y: -14 })
        grab = null
      }
      layer.addEventListener('pointerdown', down)
      layer.addEventListener('pointermove', move)
      layer.addEventListener('pointerup', up)
      layer.addEventListener('pointercancel', up)

      // Phone tilt tips the pile sideways (Android; iOS needs a permission prompt, so it is skipped there).
      const tilt = (e: DeviceOrientationEvent) => {
        if (e.gamma == null) return
        engine.gravity.x = Math.max(-0.8, Math.min(0.8, e.gamma / 50))
        if (Math.abs(e.gamma) > 12) bodies.forEach(b => b && Matter.Sleeping.set(b, false))
      }
      const canTilt = typeof DeviceOrientationEvent !== 'undefined' &&
        typeof (DeviceOrientationEvent as unknown as { requestPermission?: unknown }).requestPermission !== 'function' &&
        window.matchMedia('(pointer: coarse)').matches
      if (canTilt) window.addEventListener('deviceorientation', tilt)

      let raf = 0
      let last = performance.now()
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        const dt = Math.min(32, now - last)
        last = now
        Engine.update(engine, dt)
        for (let i = 0; i < count; i++) {
          const b = bodies[i]
          if (!b) continue
          const el = pills[i]
          el.style.transform = `translate3d(${b.position.x - el.offsetWidth / 2}px, ${b.position.y - el.offsetHeight / 2}px, 0) rotate(${b.angle}rad)`
        }
      }
      const running = () => raf !== 0
      const start = () => { if (!running()) { last = performance.now(); raf = requestAnimationFrame(frame) } }
      const stop = () => { cancelAnimationFrame(raf); raf = 0 }

      // Letters rise and the footer slides while it is being uncovered, so only
      // drop pills once it is (almost) fully open, and re-measure the letters
      // as they finish settling so the floor matches the real glyphs.
      let builtAt = -1
      const onProgress = (p: number) => {
        if (p > 0.97 && !spawned) {
          spawn()
          builtAt = p
        } else if (spawned && p > 0.97 && Math.abs(p - builtAt) > 0.005) {
          buildStatics()
          builtAt = p
        }
        if (spawned && p > 0.2 && !document.hidden) start()
        else stop()
      }
      const unsub = progress.on('change', onProgress)
      onProgress(progress.get())
      const onVis = () => onProgress(progress.get())
      document.addEventListener('visibilitychange', onVis)
      const onResize = () => { if (spawned) buildStatics() }
      document.fonts?.ready.then(() => { if (spawned && !disposed) buildStatics() })
      window.addEventListener('resize', onResize)

      cleanup = () => {
        stop()
        unsub()
        timers.forEach(t => window.clearTimeout(t))
        document.removeEventListener('visibilitychange', onVis)
        window.removeEventListener('resize', onResize)
        window.removeEventListener('deviceorientation', tilt)
        layer.removeEventListener('pointerdown', down)
        layer.removeEventListener('pointermove', move)
        layer.removeEventListener('pointerup', up)
        layer.removeEventListener('pointercancel', up)
        Engine.clear(engine)
      }
    })

    return () => {
      disposed = true
      cleanup()
    }
  }, [hostRef, wordRef, progress])

  return (
    <div ref={layerRef} className="pit" aria-hidden="true">
      {SKILLS.map(s => (
        <span key={s.t} className={`pit-pill font-mono${s.hot ? ' is-hot' : ''}`} data-cursor="Throw">
          {s.t}
        </span>
      ))}
    </div>
  )
}
