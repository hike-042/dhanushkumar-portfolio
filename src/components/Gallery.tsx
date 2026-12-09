'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import AgentSection from './ui/agent-section'
import SectionLabel from './ui/section-label'
import WordReveal from './ui/word-reveal'

const photos = [
  '/gallery/photo1.jpg',
  '/gallery/photo2.jpg',
  '/gallery/photo3.jpg',
  '/gallery/photo4.jpg',
  '/gallery/photo5.jpg',
  '/gallery/photo6.jpg',
  '/gallery/photo7.jpeg',
  '/gallery/photo8.jpg',
]

const STORY_MS = 4200

/* Stories: an Instagram-style viewer. Segmented bars, auto-advance,
   tap the left or right half to move, hold (or hover) to pause. */
function Stories() {
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduced = useReducedMotion()
  const go = useCallback((d: number) => setIdx(i => (i + d + photos.length) % photos.length), [])

  useEffect(() => {
    if (paused || reduced) return
    const t = window.setTimeout(() => go(1), STORY_MS)
    return () => window.clearTimeout(t)
  }, [idx, paused, reduced, go])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(1)
    if (e.key === 'ArrowLeft') go(-1)
  }

  return (
    <div className="st" onKeyDown={onKey}>
      <div className="st-backdrop" aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.img key={idx} src={photos[idx]} alt="" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }} />
        </AnimatePresence>
      </div>

      <div
        className="st-frame"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onPointerDown={e => e.pointerType !== 'mouse' && setPaused(true)}
        onPointerUp={e => e.pointerType !== 'mouse' && setPaused(false)}
      >
        <div className="st-bars" aria-hidden="true">
          {photos.map((_, i) => (
            <span key={i} className="st-bar">
              <i
                key={i === idx ? `on-${idx}` : 'off'}
                className={i < idx ? 'is-done' : i === idx ? 'is-on' : undefined}
                style={i === idx ? { animationDuration: `${STORY_MS}ms`, animationPlayState: paused || reduced ? 'paused' : 'running' } : undefined}
              />
            </span>
          ))}
        </div>
        <div className="st-top font-mono">
          <span className="st-av font-fraunces">A</span>
          <span>arco · moments</span>
          <span className="st-count">
            {String(idx + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
          </span>
        </div>

        <AnimatePresence initial={false} mode="popLayout">
          <motion.img
            key={idx}
            className="st-photo"
            src={photos[idx]}
            alt={`Gallery photo ${idx + 1} of ${photos.length}`}
            initial={{ opacity: 0, scale: 1.06 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            draggable={false}
          />
        </AnimatePresence>

        <button type="button" className="st-tap is-prev" onClick={() => go(-1)} aria-label="Previous photo" />
        <button type="button" className="st-tap is-next" onClick={() => go(1)} aria-label="Next photo" />
      </div>

      <div className="st-thumbs" role="tablist" aria-label="Choose a photo">
        {photos.map((src, i) => (
          <button
            key={src}
            type="button"
            role="tab"
            aria-selected={i === idx}
            aria-label={`Photo ${i + 1}`}
            className={`st-thumb${i === idx ? ' is-active' : ''}`}
            onClick={() => setIdx(i)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  )
}

/* Scrapbook: hand-placed spots (percent of the board) and a slight tilt for each print. */
const SPOTS = [
  { x: 2, y: 6, r: -6, w: 26 },
  { x: 24, y: 30, r: 4, w: 24 },
  { x: 44, y: 2, r: -3, w: 20 },
  { x: 61, y: 24, r: 7, w: 17 },
  { x: 77, y: 4, r: -5, w: 21 },
  { x: 6, y: 50, r: 3, w: 22 },
  { x: 38, y: 48, r: -8, w: 14 },
  { x: 70, y: 52, r: 5, w: 24 },
]

function Scrapbook() {
  const boardRef = useRef<HTMLDivElement>(null)
  const [order, setOrder] = useState(() => photos.map((_, i) => i))
  const bringToFront = (i: number) => setOrder(o => [...o.filter(n => n !== i), i])

  return (
    <div ref={boardRef} className="scrapbook" aria-label="Photo scrapbook: drag the prints around">
      {photos.map((src, i) => {
        const spot = SPOTS[i % SPOTS.length]
        return (
          <motion.figure
            key={src}
            className="scrap"
            drag
            dragConstraints={boardRef}
            dragElastic={0.15}
            dragMomentum={false}
            onPointerDown={() => bringToFront(i)}
            initial={{ opacity: 0, y: 30, rotate: 0, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, rotate: spot.r, scale: 1 }}
            transition={{ duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            whileDrag={{ scale: 1.04, rotate: 0 }}
            style={{ left: `${spot.x}%`, top: `${spot.y}%`, width: `${spot.w}%`, zIndex: order.indexOf(i) + 1 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`Gallery photo ${i + 1}`} draggable={false} loading="lazy" />
          </motion.figure>
        )
      })}
      <span className="scrapbook-hint">drag the prints around</span>
    </div>
  )
}

export default function Gallery() {
  const [view, setView] = useState<'stories' | 'scrapbook'>('stories')

  return (
    <AgentSection id="gallery">
      <SectionLabel>Gallery</SectionLabel>
      <h2 className="font-fraunces section-title" data-agent="h2.title">
        <WordReveal text={'Moments that\nmattered.'} />
      </h2>

      <div className="flow-tabs" role="tablist" aria-label="Gallery view" style={{ marginBottom: 28 }} data-agent="nav.views">
        {(['stories', 'scrapbook'] as const).map(v => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            className={`flow-tab${view === v ? ' is-active' : ''}`}
            onClick={() => setView(v)}
          >
            {view === v && <motion.span layoutId="gallery-view-pill" className="flow-tab-pill" />}
            <span style={{ position: 'relative' }}>{v === 'stories' ? 'Stories' : 'Scrapbook'}</span>
          </button>
        ))}
      </div>

      <div data-agent="div.viewer">{view === 'scrapbook' ? <Scrapbook /> : <Stories />}</div>
    </AgentSection>
  )
}
