'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import SectionLabel from './ui/section-label'
import { LENS_BLUR } from './lens-blur'

/* Through my lens: Dhanush's own sky photographs, ordered as one day passing,
   from daylight through gold, red and purple to dusk. A masonry wall shows
   them all at once; hovering a photo tints the section with its colour, and
   tapping opens it full screen to swipe through. Colours were sampled from
   each photo.

   Techniques used:
   - Shared-element transition: the tapped photo flies from its tile into
     the viewer and back (framer-motion layoutId).
   - Blur-up loading: a 16px preview of each photo shows until it loads.
   - Depth: the columns drift at different speeds while you scroll.
   - Ambient light: a heavily blurred copy of the open photo glows behind it.
   - Neighbouring photos load in the background so swiping is instant. */
type Shot = { src: string; w: number; h: number; bg: string; glow: string; alt: string }

const SHOTS: Shot[] = [
  { src: '/gallery/lens-01.jpg', w: 716,  h: 1600, bg: '#1e1d24', glow: '#9a93ad', alt: 'Clouds and a tree seen from inside a rock opening' },
  { src: '/gallery/lens-02.jpg', w: 1600, h: 900,  bg: '#1d2127', glow: '#93a2b2', alt: 'Sun behind a palm, framed between two walls' },
  { src: '/gallery/lens-03.jpg', w: 1600, h: 900,  bg: '#1d2127', glow: '#93a2b2', alt: 'Sun breaking through clouds between city buildings' },
  { src: '/gallery/lens-04.jpg', w: 1600, h: 900,  bg: '#1f2124', glow: '#a3a39a', alt: 'Sun rays over a fuel station between tower blocks' },
  { src: '/gallery/lens-05.jpg', w: 1600, h: 900,  bg: '#2e1e13', glow: '#c68151', alt: 'Grey clouds over an orange horizon, crossed by power lines' },
  { src: '/gallery/lens-06.jpg', w: 900,  h: 1600, bg: '#2a1e18', glow: '#b68061', alt: 'Coconut palms against peach evening clouds' },
  { src: '/gallery/lens-07.jpg', w: 1600, h: 900,  bg: '#2a1e17', glow: '#b9815e', alt: 'Golden sunset framed by a metro viaduct' },
  { src: '/gallery/lens-08.jpg', w: 1600, h: 900,  bg: '#2e1c13', glow: '#c77651', alt: 'Tree silhouettes under orange streaks and a teal sky' },
  { src: '/gallery/lens-09.jpg', w: 1600, h: 900,  bg: '#301611', glow: '#ce604a', alt: 'Coral sky over a row of palms' },
  { src: '/gallery/lens-10.jpg', w: 1600, h: 900,  bg: '#311011', glow: '#cf4849', alt: 'Red sky over palms, framed by an overpass' },
  { src: '/gallery/lens-12.jpg', w: 1600, h: 900,  bg: '#311110', glow: '#d14b47', alt: 'Red sky over palms with traffic lights below' },
  { src: '/gallery/lens-13.jpg', w: 1600, h: 900,  bg: '#271630', glow: '#b8679e', alt: 'Purple and orange sunset over trees and a building' },
  { src: '/gallery/lens-15.jpg', w: 1600, h: 716,  bg: '#321f0f', glow: '#d48343', alt: 'Sun setting over a wide rocky river' },
  { src: '/gallery/lens-16.jpg', w: 900,  h: 1600, bg: '#2e1f13', glow: '#c78351', alt: 'Sun setting at the end of a city street' },
  { src: '/gallery/lens-18.jpg', w: 900,  h: 1600, bg: '#33240e', glow: '#de9a39', alt: 'Sun bursting through clouds above hills' },
  { src: '/gallery/lens-20.jpg', w: 1600, h: 900,  bg: '#141826', glow: '#7a86b8', alt: 'Last light between two buildings at dusk' },
]

const pad = (n: number) => String(n).padStart(2, '0')
const EASE = [0.22, 1, 0.36, 1] as const

type ViewerProps = { i: number; origin: number; flyId: string; go: (d: number) => void; jump: (k: number) => void; close: () => void }

function Viewer({ i, origin, flyId, go, jump, close }: ViewerProps) {
  const p = SHOTS[i]
  const n = SHOTS.length
  const root = useRef<HTMLDivElement>(null)
  const thumbs = useRef<HTMLDivElement>(null)
  const startX = useRef<number | null>(null)
  const swiped = useRef(false)
  const closeBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
      // Keep Tab inside the viewer while it is open.
      if (e.key === 'Tab' && root.current) {
        const f = root.current.querySelectorAll<HTMLElement>('button')
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    window.addEventListener('keydown', onKey)
    window.__lenis?.stop()
    closeBtn.current?.focus()
    return () => { window.removeEventListener('keydown', onKey); window.__lenis?.start() }
  }, [go, close])

  // Keep the active thumbnail in view.
  useEffect(() => {
    // Scroll only the strip itself; scrollIntoView would also shift the viewer.
    const row = thumbs.current
    const t = row?.children[i] as HTMLElement | undefined
    if (row && t) row.scrollTo({ left: t.offsetLeft - row.clientWidth / 2 + t.offsetWidth / 2, behavior: 'smooth' })
  }, [i])

  const stop = (e: React.SyntheticEvent) => e.stopPropagation()

  return (
    <motion.div
      ref={root}
      className="ln-view" role="dialog" aria-modal="true" aria-label={`Photo ${i + 1} of ${n}`}
      style={{ ['--ln-bg' as string]: p.bg, ['--ln-glow' as string]: p.glow }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
      onClick={() => { if (!swiped.current) close(); swiped.current = false }}
      onPointerDown={e => { startX.current = (e.target as HTMLElement).closest('.ln-thumbs') ? null : e.clientX }}
      onPointerUp={e => {
        if (startX.current === null) return
        const dx = e.clientX - startX.current
        startX.current = null
        if (Math.abs(dx) > 50) { swiped.current = true; go(dx < 0 ? 1 : -1) }
      }}
    >
      {/* Ambient light: the photo itself, blurred far out behind it. */}
      <AnimatePresence initial={false}>
        <motion.div key={p.src} className="ln-amb" aria-hidden="true"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
          <Image src={p.src} alt="" fill sizes="100vw" />
        </motion.div>
      </AnimatePresence>

      <div className="ln-stage">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.figure
            key={p.src}
            layoutId={i === origin ? flyId : undefined}
            className="ln-view-img" onClick={stop}
            style={{ aspectRatio: `${p.w} / ${p.h}`, ['--r' as string]: p.w / p.h }}
            initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.45, ease: EASE }}
          >
            <Image src={p.src} alt={p.alt} fill sizes="100vw" priority placeholder="blur" blurDataURL={LENS_BLUR[p.src]} />
          </motion.figure>
        </AnimatePresence>
      </div>

      {/* Load the neighbours now so the next swipe is instant. */}
      <div className="ln-preload" aria-hidden="true">
        {[1, -1].map(d => { const q = SHOTS[(i + d + n) % n]; return <Image key={q.src} src={q.src} alt="" fill sizes="100vw" /> })}
      </div>

      <div className="ln-view-foot" onClick={stop}>
        <div className="ln-view-bar">
          <button type="button" onClick={() => go(-1)} aria-label="Previous photo">&larr;</button>
          <span><b>{pad(i + 1)}</b> / {pad(n)}</span>
          <button type="button" onClick={() => go(1)} aria-label="Next photo">&rarr;</button>
        </div>
        <div className="ln-thumbs" ref={thumbs}>
          {SHOTS.map((q, k) => (
            <button key={q.src} type="button" className={`ln-thumb${k === i ? ' is-on' : ''}`}
              onClick={() => jump(k)} aria-label={`Show photo ${k + 1}`} aria-current={k === i ? 'true' : undefined}>
              <Image src={q.src} alt="" fill sizes="64px" />
            </button>
          ))}
        </div>
      </div>
      <button ref={closeBtn} type="button" className="ln-view-close" onClick={close} aria-label="Close photo">&times;</button>
    </motion.div>
  )
}

/* The field: an endless masonry of photos you can grab and fling in any
   direction. Each column loops on its own, and the columns loop sideways,
   so there is no edge. Positions are written straight to the DOM every
   frame (no React re-render): offsets ease toward their target, and the
   speed of travel tilts and stretches the tiles. While you hold, the field
   draws back slightly. Scrolling the page drifts it too. */
type Tile = { key: string; i: number; col: number; y: number; h: number; dup: boolean }
type Field = { tiles: Tile[]; colW: number; gap: number; ncol: number; colH: number[]; width: number }

function buildField(vw: number, vh: number): Field {
  const phone = vw < 760
  const colW = phone ? Math.round(vw * 0.44) : Math.round(Math.min(320, Math.max(220, vw * 0.2)))
  const gap = phone ? 10 : 18
  // Enough columns that the sideways loop is never visible.
  const ncol = Math.max(6, Math.ceil((vw + colW * 2) / (colW + gap)) + 1)
  const tiles: Tile[] = []
  const colH: number[] = []
  const seen = new Set<number>()
  for (let c = 0; c < ncol; c++) {
    let y = 0, k = (c * 5) % SHOTS.length
    // Fill each column until it is taller than two screens, so its loop is hidden too.
    while (y < Math.max(vh * 2, 1600)) {
      const p = SHOTS[k]
      const h = Math.round(colW * p.h / p.w)
      tiles.push({ key: `${c}-${y}`, i: k, col: c, y, h, dup: seen.has(k) })
      seen.add(k)
      y += h + gap
      k = (k + 3) % SHOTS.length
    }
    colH.push(y)
  }
  return { tiles, colW, gap, ncol, colH, width: ncol * (colW + gap) }
}

const mod = (a: number, b: number) => ((a % b) + b) % b

export default function Lens() {
  const reduced = !!useReducedMotion()
  const stage = useRef<HTMLDivElement>(null)
  const cursor = useRef<HTMLDivElement>(null)
  const tileEls = useRef<(HTMLButtonElement | null)[]>([])
  const [field, setField] = useState<Field | null>(null)
  const [tint, setTint] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const [origin, setOrigin] = useState(0)
  const [flyId, setFlyId] = useState('')
  const [mounted, setMounted] = useState(false)
  const [label, setLabel] = useState<'Drag' | 'View'>('Drag')

  // Motion state, kept out of React.
  const m = useRef({ x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, zoom: 1, tzoom: 1, drag: false, sx: 0, sy: 0, px: 0, py: 0, moved: 0, last: 0, cx: -100, cy: -100, scroll: 0, paused: false, inside: false })

  useEffect(() => {
    setMounted(true)
    const make = () => { const r = stage.current?.getBoundingClientRect(); setField(buildField(window.innerWidth, r?.height || window.innerHeight)) }
    make()
    let t = 0
    const onResize = () => { window.clearTimeout(t); t = window.setTimeout(make, 150) }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // The frame loop.
  useEffect(() => {
    if (!field) return
    const s = m.current
    let raf = 0
    const tick = () => {
      raf = requestAnimationFrame(tick)
      if (s.paused) return
      const el = stage.current
      if (!el) return
      // Page scroll drifts the field upward a little faster than the page.
      const r = el.getBoundingClientRect()
      const scrollY = -r.top * 0.35
      if (!s.drag && !reduced) { s.tx += s.vx; s.ty += s.vy; s.vx *= 0.94; s.vy *= 0.94; s.tx -= 0.25 }
      const k = reduced ? 1 : 0.1
      const px = s.x, py = s.y
      s.x += (s.tx - s.x) * k
      s.y += (s.ty + scrollY - s.y) * k
      s.zoom += (s.tzoom - s.zoom) * 0.12
      const dx = s.x - px, dy = s.y - py
      const skew = reduced ? 0 : Math.max(-8, Math.min(8, dx * 0.25))
      const stretch = reduced ? 1 : 1 + Math.min(0.08, Math.abs(dy) * 0.003)
      const W = el.clientWidth, H = el.clientHeight
      const { tiles, colW, gap, colH, width } = field
      for (let n = 0; n < tiles.length; n++) {
        const t = tiles[n], b = tileEls.current[n]
        if (!b) continue
        const x = mod(t.col * (colW + gap) + s.x + colW, width) - colW
        const y = mod(t.y + s.y + t.h, colH[t.col]) - t.h - (colH[t.col] - H) / 2
        // Pull toward the centre while held, for the drawn-back look.
        const z = s.zoom
        const fx = W / 2 + (x + colW / 2 - W / 2) * z - colW / 2
        const fy = H / 2 + (y + t.h / 2 - H / 2) * z - t.h / 2
        b.style.transform = `translate3d(${fx.toFixed(1)}px, ${fy.toFixed(1)}px, 0) scale(${z.toFixed(3)}) skewX(${skew.toFixed(2)}deg) scaleY(${stretch.toFixed(3)})`
      }
      if (cursor.current) cursor.current.style.transform = `translate3d(${s.cx}px, ${s.cy}px, 0)`
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [field, reduced])

  // Pointer: drag to pan with momentum; a press that barely moves is a click.
  const onDown = (e: React.PointerEvent) => {
    const s = m.current
    s.drag = true; s.moved = 0; s.sx = s.px = e.clientX; s.sy = s.py = e.clientY; s.vx = s.vy = 0; s.last = performance.now()
    if (!reduced) s.tzoom = 0.92
  }
  const onMove = (e: React.PointerEvent) => {
    const s = m.current
    const r = stage.current?.getBoundingClientRect()
    if (r) { s.cx = e.clientX - r.left; s.cy = e.clientY - r.top }
    if (!s.drag) return
    const dx = e.clientX - s.px, dy = e.clientY - s.py
    s.tx += dx * 1.2; s.ty += e.pointerType === 'touch' ? 0 : dy * 1.2
    const now = performance.now(), dt = Math.max(1, now - s.last)
    s.vx = dx / dt * 16; s.vy = e.pointerType === 'touch' ? 0 : dy / dt * 16
    s.px = e.clientX; s.py = e.clientY; s.last = now
    s.moved = Math.max(s.moved, Math.hypot(e.clientX - s.sx, e.clientY - s.sy))
  }
  const onUp = () => { const s = m.current; s.drag = false; s.tzoom = 1 }

  const show = useCallback((tileIndex: number) => {
    if (!field || m.current.moved > 6) return
    const t = field.tiles[tileIndex]
    m.current.paused = true
    setOrigin(t.i); setFlyId(`ln-fly-${t.key}`); setOpen(t.i)
  }, [field])

  const n = SHOTS.length
  const go = useCallback((d: number) => setOpen(o => (o === null ? o : (o + d + n) % n)), [n])
  const jump = useCallback((k: number) => setOpen(k), [])
  const close = useCallback(() => setOpen(o => {
    if (o !== null) document.querySelector<HTMLElement>(`[data-photo="${o}"]:not([tabindex="-1"])`)?.focus({ preventScroll: true })
    window.setTimeout(() => { m.current.paused = false }, 650)
    return null
  }), [])

  // Keyboard: bring a focused tile to the middle of the field.
  const onFocusTile = (tileIndex: number) => {
    if (!field || !stage.current) return
    const t = field.tiles[tileIndex], s = m.current
    const W = stage.current.clientWidth, H = stage.current.clientHeight
    const x = mod(t.col * (field.colW + field.gap) + s.x + field.colW, field.width) - field.colW
    const y = mod(t.y + s.y + t.h, field.colH[t.col]) - t.h - (field.colH[t.col] - H) / 2
    s.tx += W / 2 - (x + field.colW / 2); s.ty += H / 2 - (y + t.h / 2)
    setTint(t.i)
  }

  const t = SHOTS[tint]

  return (
    <section
      id="lens" className="ln ln-field" aria-label="Through my lens: sky photographs"
      style={{ ['--ln-bg' as string]: t.bg, ['--ln-glow' as string]: t.glow }}
    >
      <div className="ln-head">
        <SectionLabel>Through my lens</SectionLabel>
        <h2 className="ln-title">I keep looking up.</h2>
        <p className="ln-sub">Skies I&rsquo;ve stopped for, from daylight to dusk. All shot on my phone.</p>
      </div>

      <div
        ref={stage} className="ln-stage-field"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onPointerEnter={e => { if (e.pointerType !== 'mouse') return; m.current.inside = true; stage.current?.classList.add('is-in'); document.documentElement.classList.add('ln-cursor-on') }}
        onPointerLeave={() => { onUp(); m.current.inside = false; stage.current?.classList.remove('is-in'); document.documentElement.classList.remove('ln-cursor-on') }}
      >
        {field?.tiles.map((tl, k) => {
          const p = SHOTS[tl.i]
          const lifted = open !== null && flyId === `ln-fly-${tl.key}`
          return (
            <button
              key={tl.key} ref={el => { tileEls.current[k] = el }}
              type="button" className="ln-cell" data-photo={tl.i}
              style={{ width: field.colW, height: tl.h, ['--ln-tile' as string]: p.bg }}
              tabIndex={tl.dup ? -1 : 0} aria-hidden={tl.dup || undefined}
              aria-label={tl.dup ? undefined : `Open photo ${tl.i + 1}: ${p.alt}`}
              onClick={() => show(k)}
              onFocus={() => onFocusTile(k)}
              onMouseEnter={() => { setTint(tl.i); setLabel('View') }}
              onMouseLeave={() => setLabel('Drag')}
              draggable={false}
            >
              {!lifted && (
                <motion.div layoutId={`ln-fly-${tl.key}`} className="ln-tile-img" transition={{ duration: 0.55, ease: EASE }}>
                  <Image src={p.src} alt="" fill sizes={`${field.colW}px`} placeholder="blur" blurDataURL={LENS_BLUR[p.src]} draggable={false} />
                </motion.div>
              )}
            </button>
          )
        })}
        <div ref={cursor} className="ln-cursor" aria-hidden="true"><span>{label}</span></div>
        <p className="ln-hint" aria-hidden="true">Drag to explore &middot; tap a sky to open it</p>
      </div>

      {mounted && createPortal(
        <AnimatePresence>{open !== null && <Viewer key="v" i={open} origin={origin} flyId={flyId} go={go} jump={jump} close={close} />}</AnimatePresence>,
        document.body,
      )}
    </section>
  )
}
