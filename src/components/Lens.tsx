'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { motion, useScroll, useTransform, useMotionValueEvent, useReducedMotion } from 'framer-motion'
import SectionLabel from './ui/section-label'

/* Through my lens: Dhanush's own sky photographs, ordered as one day passing,
   from daylight through gold, red and purple to dusk. The section pins and
   the strip slides sideways as you scroll; the background takes on the
   colour of the photo in front of you. Colours were sampled from each photo. */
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
  { src: '/gallery/lens-11.jpg', w: 1600, h: 900,  bg: '#311011', glow: '#cf4849', alt: 'The same red sky a moment later' },
  { src: '/gallery/lens-12.jpg', w: 1600, h: 900,  bg: '#311110', glow: '#d14b47', alt: 'Red sky over palms with traffic lights below' },
  { src: '/gallery/lens-13.jpg', w: 1600, h: 900,  bg: '#271630', glow: '#b8679e', alt: 'Purple and orange sunset over trees and a building' },
  { src: '/gallery/lens-14.jpg', w: 1600, h: 900,  bg: '#22132c', glow: '#a75c95', alt: 'The purple sky deepening as the light goes' },
  { src: '/gallery/lens-15.jpg', w: 1600, h: 716,  bg: '#321f0f', glow: '#d48343', alt: 'Sun setting over a wide rocky river' },
  { src: '/gallery/lens-16.jpg', w: 900,  h: 1600, bg: '#2e1f13', glow: '#c78351', alt: 'Sun setting at the end of a city street' },
  { src: '/gallery/lens-17.jpg', w: 1600, h: 716,  bg: '#331f0f', glow: '#d58342', alt: 'The river at sunset, glowing gold' },
  { src: '/gallery/lens-18.jpg', w: 900,  h: 1600, bg: '#33240e', glow: '#de9a39', alt: 'Sun bursting through clouds above hills' },
  { src: '/gallery/lens-19.jpg', w: 900,  h: 1600, bg: '#1c1c20', glow: '#8f8a80', alt: 'The same hills as dark clouds close in' },
  { src: '/gallery/lens-20.jpg', w: 1600, h: 900,  bg: '#141826', glow: '#7a86b8', alt: 'Last light between two buildings at dusk' },
]

// Scroll distance per pixel of sideways travel; under 1 moves the strip faster than the page.
const SPEED = 0.5

const pad = (n: number) => String(n).padStart(2, '0')

export default function Lens() {
  const reduced = useReducedMotion()
  const wrap = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [dist, setDist] = useState(0)
  const [active, setActive] = useState(0)

  // How far the strip has to travel: its full width minus the viewport.
  useEffect(() => {
    const el = track.current
    if (!el) return
    const measure = () => {
      // Enough end padding that the last photo can come to the middle.
      const last = el.lastElementChild as HTMLElement | null
      if (last) el.style.paddingRight = `${Math.max(24, (window.innerWidth - last.offsetWidth) / 2)}px`
      setDist(Math.max(0, el.scrollWidth - window.innerWidth))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('resize', measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure) }
  }, [])

  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] })
  const x = useTransform(scrollYProgress, p => -p * dist)
  const bar = useTransform(scrollYProgress, [0, 1], [0, 1])

  // The photo nearest the middle of the screen sets the colour. Worked out
  // from the strip's offset, not from on-screen boxes, which lag a frame.
  const pick = (shift: number) => {
    const el = track.current
    if (!el) return
    const mid = window.innerWidth / 2 - shift
    let best = 0, bestD = Infinity
    Array.from(el.children).forEach((c, i) => {
      const e = c as HTMLElement
      const d = Math.abs(e.offsetLeft + e.offsetWidth / 2 - mid)
      if (d < bestD) { bestD = d; best = i }
    })
    setActive(best)
  }
  useMotionValueEvent(x, 'change', v => { if (!reduced) pick(v) })
  // Without the pinned strip (reduced motion) the row scrolls natively.
  useEffect(() => {
    const el = track.current
    if (!reduced || !el) return
    const on = () => pick(-el.scrollLeft)
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [reduced])

  const s = SHOTS[active]
  const pinned = !reduced

  return (
    <section
      id="lens"
      ref={wrap}
      className={`ln${pinned ? ' is-pinned' : ''}`}
      aria-label="Through my lens: sky photographs"
      style={{
        ['--ln-bg' as string]: s.bg,
        ['--ln-glow' as string]: s.glow,
        height: pinned ? `calc(100svh + ${Math.round(dist * SPEED)}px)` : undefined,
      }}
    >
      <div className="ln-pin">
        <div className="ln-head">
          <SectionLabel>Through my lens</SectionLabel>
          <h2 className="ln-title">I keep looking up.</h2>
          <p className="ln-sub">Skies I&rsquo;ve stopped for, from daylight to dusk. All shot on my phone.</p>
        </div>

        <motion.div ref={track} className="ln-track" style={pinned ? { x } : undefined}>
          {SHOTS.map((p, i) => (
            <figure key={p.src} className={`ln-shot${i === active ? ' is-on' : ''}`} style={{ aspectRatio: `${p.w} / ${p.h}`, ['--r' as string]: p.w / p.h }}>
              <Image src={p.src} alt={p.alt} fill sizes="(max-width: 760px) 80vw, 60vw" />
            </figure>
          ))}
        </motion.div>

        <div className="ln-hud" aria-hidden="true">
          <span><b>{pad(active + 1)}</b> / {pad(SHOTS.length)}</span>
          {pinned && <span className="ln-bar"><motion.i style={{ scaleX: bar }} /></span>}
        </div>
      </div>
    </section>
  )
}
