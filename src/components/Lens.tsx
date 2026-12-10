'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import SectionLabel from './ui/section-label'

/* Through my lens: Dhanush's own sky photographs, ordered as one day passing,
   from daylight through gold, red and purple to dusk. A masonry wall shows
   them all at once; hovering a photo tints the section with its colour, and
   tapping opens it full screen to swipe through. Colours were sampled from
   each photo. */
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

function Viewer({ i, go, close }: { i: number; go: (d: number) => void; close: () => void }) {
  const p = SHOTS[i]
  const startX = useRef<number | null>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    window.__lenis?.stop()
    closeBtn.current?.focus()
    return () => { window.removeEventListener('keydown', onKey); window.__lenis?.start() }
  }, [go, close])

  return (
    <motion.div
      className="ln-view" role="dialog" aria-modal="true" aria-label={`Photo ${i + 1} of ${SHOTS.length}`}
      style={{ ['--ln-bg' as string]: p.bg, ['--ln-glow' as string]: p.glow }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}
      onClick={close}
      onPointerDown={e => { startX.current = e.clientX }}
      onPointerUp={e => {
        if (startX.current === null) return
        const dx = e.clientX - startX.current
        startX.current = null
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.figure
          key={p.src} className="ln-view-img" onClick={e => e.stopPropagation()}
          style={{ aspectRatio: `${p.w} / ${p.h}`, ['--r' as string]: p.w / p.h }}
          initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.25 }}
        >
          <Image src={p.src} alt={p.alt} fill sizes="100vw" priority />
        </motion.figure>
      </AnimatePresence>
      <div className="ln-view-bar" onClick={e => e.stopPropagation()}>
        <button type="button" onClick={() => go(-1)} aria-label="Previous photo">&larr;</button>
        <span><b>{pad(i + 1)}</b> / {pad(SHOTS.length)}</span>
        <button type="button" onClick={() => go(1)} aria-label="Next photo">&rarr;</button>
      </div>
      <button ref={closeBtn} type="button" className="ln-view-close" onClick={close} aria-label="Close photo">&times;</button>
    </motion.div>
  )
}

export default function Lens() {
  const [tint, setTint] = useState(0)
  const [open, setOpen] = useState<number | null>(null)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const n = SHOTS.length
  const go = useCallback((d: number) => setOpen(o => (o === null ? o : (o + d + n) % n)), [n])
  const close = useCallback(() => setOpen(o => {
    if (o !== null) document.getElementById(`ln-${o}`)?.focus()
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

  const t = SHOTS[tint]

  return (
    <section
      id="lens" className="ln" aria-label="Through my lens: sky photographs"
      style={{ ['--ln-bg' as string]: t.bg, ['--ln-glow' as string]: t.glow }}
    >
      <div className="ln-head">
        <SectionLabel>Through my lens</SectionLabel>
        <h2 className="ln-title">I keep looking up.</h2>
        <p className="ln-sub">Skies I&rsquo;ve stopped for, from daylight to dusk. All shot on my phone.</p>
      </div>

      <div className="ln-wall">
        {cols.map((col, c) => (
          <ul key={c} className="ln-col">
            {col.map(i => {
              const p = SHOTS[i]
              return (
                <li key={p.src}>
                  <button
                    id={`ln-${i}`} type="button" className="ln-tile"
                    style={{ aspectRatio: `${p.w} / ${p.h}` }}
                    onMouseEnter={() => setTint(i)} onFocus={() => setTint(i)}
                    onClick={() => setOpen(i)}
                    aria-label={`Open photo ${i + 1}: ${p.alt}`}
                  >
                    <Image src={p.src} alt="" fill sizes="(max-width: 760px) 50vw, 33vw" />
                    <span className="ln-num" aria-hidden="true">{pad(i + 1)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        ))}
      </div>

      {mounted && createPortal(
        <AnimatePresence>{open !== null && <Viewer key="v" i={open} go={go} close={close} />}</AnimatePresence>,
        document.body,
      )}
    </section>
  )
}
