'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion, type MotionValue } from 'framer-motion'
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
const phId = (i: number) => `ln-ph-${i}`
const EASE = [0.22, 1, 0.36, 1] as const

type ViewerProps = { i: number; origin: number; go: (d: number) => void; jump: (k: number) => void; close: () => void }

function Viewer({ i, origin, go, jump, close }: ViewerProps) {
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
            layoutId={i === origin ? phId(i) : undefined}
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

/* Each column drifts at its own speed while the wall passes; on phones and
   with reduced motion they stay still. */
const DRIFT = [0, -70, 40]

function Column({ col, c, y, open, origin, setTint, setOpen, reduced }: {
  col: number[]; c: number; y: MotionValue<number> | undefined; open: number | null; origin: number
  setTint: (i: number) => void; setOpen: (i: number) => void; reduced: boolean
}) {
  return (
    <motion.ul className="ln-col" style={y ? { y } : undefined}>
      {col.map((i, row) => {
        const p = SHOTS[i]
        const lifted = open !== null && origin === i
        return (
          <motion.li key={p.src}
            initial={reduced ? false : { opacity: 0, y: 48 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -8% 0px' }}
            transition={{ duration: 0.8, ease: EASE, delay: (c * 0.08 + row * 0.04) % 0.4 }}
          >
            <button
              id={`ln-${i}`} type="button" className="ln-tile"
              style={{ aspectRatio: `${p.w} / ${p.h}`, ['--ln-tile' as string]: p.bg }}
              onMouseEnter={() => setTint(i)} onFocus={() => setTint(i)}
              onClick={() => setOpen(i)}
              aria-label={`Open photo ${i + 1}: ${p.alt}`}
            >
              {!lifted && (
                <motion.div layoutId={phId(i)} className="ln-tile-img" transition={{ duration: 0.55, ease: EASE }}>
                  <Image src={p.src} alt="" fill sizes="(max-width: 760px) 50vw, 33vw" placeholder="blur" blurDataURL={LENS_BLUR[p.src]} />
                </motion.div>
              )}
              <span className="ln-num" aria-hidden="true">{pad(i + 1)}</span>
            </button>
          </motion.li>
        )
      })}
    </motion.ul>
  )
}

export default function Lens() {
  const reduced = !!useReducedMotion()
  const wrap = useRef<HTMLElement>(null)
  const [tint, setTint] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const [origin, setOrigin] = useState(0)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const n = SHOTS.length
  const show = useCallback((i: number) => { setOrigin(i); setOpen(i) }, [])
  const go = useCallback((d: number) => setOpen(o => (o === null ? o : (o + d + n) % n)), [n])
  const jump = useCallback((k: number) => setOpen(k), [])
  const close = useCallback(() => setOpen(o => {
    if (o !== null) document.getElementById(`ln-${o}`)?.focus({ preventScroll: true })
    return null
  }), [])

  // True masonry: each photo goes into the shortest column so far, which
  // keeps the day's order reading left to right, top to bottom.
  const [ncol, setNcol] = useState(3)
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)')
    const on = () => setNcol(mq.matches ? 2 : 3)
    on(); mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  const cols = useMemo(() => {
    const out: number[][] = Array.from({ length: ncol }, () => [])
    const hgt = new Array(ncol).fill(0)
    SHOTS.forEach((p, i) => {
      const c = hgt.indexOf(Math.min(...hgt))
      out[c].push(i); hgt[c] += p.h / p.w
    })
    return out
  }, [ncol])

  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start end', 'end start'] })
  const y0 = useTransform(scrollYProgress, [0, 1], [-DRIFT[0], DRIFT[0]])
  const y1 = useTransform(scrollYProgress, [0, 1], [-DRIFT[1], DRIFT[1]])
  const y2 = useTransform(scrollYProgress, [0, 1], [-DRIFT[2], DRIFT[2]])
  const drift = reduced || ncol < 3 ? [] : [y0, y1, y2]

  const t = SHOTS[tint]

  return (
    <section
      id="lens" ref={wrap} className="ln" aria-label="Through my lens: sky photographs"
      style={{ ['--ln-bg' as string]: t.bg, ['--ln-glow' as string]: t.glow }}
    >
      <div className="ln-head">
        <SectionLabel>Through my lens</SectionLabel>
        <h2 className="ln-title">I keep looking up.</h2>
        <p className="ln-sub">Skies I&rsquo;ve stopped for, from daylight to dusk. All shot on my phone.</p>
      </div>

      <div className="ln-wall">
        {cols.map((col, c) => (
          <Column key={c} col={col} c={c} y={drift[c]} open={open} origin={origin}
            setTint={setTint} setOpen={show} reduced={reduced} />
        ))}
      </div>

      {mounted && createPortal(
        <AnimatePresence>{open !== null && <Viewer key="v" i={open} origin={origin} go={go} jump={jump} close={close} />}</AnimatePresence>,
        document.body,
      )}
    </section>
  )
}
