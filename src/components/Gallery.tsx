'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import AgentSection from './ui/agent-section'
import SectionLabel from './ui/section-label'
import WordReveal from './ui/word-reveal'
import LiquidImage from './ui/liquid-image'
import ImageTrail from './ui/image-trail'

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

/* Stories as a 3D cover-flow: the current story plays in the middle with
   segmented bars and auto-advance; its neighbours sit angled in depth on
   either side. Swipe or drag, tap a side story, use the arrow keys, or
   hover / hold to pause. */
function Stories() {
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const [near, setNear] = useState(false)
  const reduced = useReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const startX = useRef<number | null>(null)
  const n = photos.length
  const go = useCallback((d: number) => setIdx(i => (i + d + n) % n), [n])

  // Photos wait until the reader is some way down the page (8000px is about ten
  // seconds of fast scrolling on a slow phone), so they never hold up the page load
  // (and the loading screen with it). Watch the parent: this block starts clipped
  // shut (data-unveil), which an IntersectionObserver reads as invisible.
  useEffect(() => {
    const el = rootRef.current?.parentElement
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        setNear(true)
        io.disconnect()
      },
      { rootMargin: '8000px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (paused || reduced) return
    const t = window.setTimeout(() => go(1), STORY_MS)
    return () => window.clearTimeout(t)
  }, [idx, paused, reduced, go])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(1)
    if (e.key === 'ArrowLeft') go(-1)
  }

  // Signed distance from the current story, wrapped to the shortest way round.
  const offset = (i: number) => {
    let o = i - idx
    if (o > n / 2) o -= n
    if (o < -n / 2) o += n
    return o
  }

  return (
    <div ref={rootRef} className="st cf" onKeyDown={onKey} data-unveil>
      <div className="st-backdrop" aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.img key={idx} loading={near ? undefined : 'lazy'} src={photos[idx]} alt="" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }} />
        </AnimatePresence>
      </div>

      <div
        className="cf-stage"
        onPointerDown={e => {
          startX.current = e.clientX
          if (e.pointerType !== 'mouse') setPaused(true)
        }}
        onPointerUp={e => {
          if (e.pointerType !== 'mouse') setPaused(false)
          if (startX.current === null) return
          const dx = e.clientX - startX.current
          startX.current = null
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
        }}
        onPointerCancel={() => {
          startX.current = null
          setPaused(false)
        }}
      >
        {photos.map((src, i) => {
          const o = offset(i)
          const a = Math.abs(o)
          const isCur = o === 0
          return (
            <motion.div
              key={src}
              className={`cf-card${isCur ? ' is-current' : ''}`}
              style={{ zIndex: 10 - a, pointerEvents: a > 2 ? 'none' : 'auto' }}
              initial={false}
              animate={{
                x: `${o * 58}%`,
                z: -a * 180,
                rotateY: o === 0 ? 0 : o < 0 ? 38 : -38,
                scale: isCur ? 1 : 0.9,
                opacity: a > 2 ? 0 : 1,
                filter: isCur ? 'brightness(1) saturate(1)' : `brightness(${a > 1 ? 0.35 : 0.55}) saturate(.7)`,
              }}
              transition={{ duration: reduced ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={isCur ? () => setPaused(true) : undefined}
              onMouseLeave={isCur ? () => setPaused(false) : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="st-photo"
                src={src}
                alt={isCur ? `Gallery photo ${i + 1} of ${n}` : ''}
                draggable={false}
                loading={near && a <= 1 ? undefined : 'lazy'}
                fetchPriority={isCur ? 'high' : undefined}
              />
              {isCur && near && !reduced && <LiquidImage src={src} />}
              <span className="cf-shine" aria-hidden="true" />

              {isCur ? (
                <>
                  <div className="st-bars" aria-hidden="true">
                    {photos.map((_, j) => (
                      <span key={j} className="st-bar">
                        <i
                          key={j === idx ? `on-${idx}` : 'off'}
                          className={j < idx ? 'is-done' : j === idx ? 'is-on' : undefined}
                          style={j === idx ? { animationDuration: `${STORY_MS}ms`, animationPlayState: paused || reduced ? 'paused' : 'running' } : undefined}
                        />
                      </span>
                    ))}
                  </div>
                  <div className="st-top font-mono">
                    <span className="st-av font-fraunces">D</span>
                    <span>dhanush · moments</span>
                    <span className="st-count">
                      {String(idx + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
                    </span>
                  </div>
                  <button type="button" className="st-tap is-prev" onClick={() => go(-1)} aria-label="Previous photo" />
                  <button type="button" className="st-tap is-next" onClick={() => go(1)} aria-label="Next photo" />
                </>
              ) : (
                a <= 2 && (
                  <button type="button" className="cf-pick" onClick={() => go(o)} aria-label={`Show photo ${i + 1}`} />
                )
              )}
            </motion.div>
          )
        })}
      </div>

      <div className="cf-nav">
        <button type="button" className="cf-arrow" onClick={() => go(-1)} aria-label="Previous photo">
          ←
        </button>
        <div className="cf-dots" role="tablist" aria-label="Choose a photo">
          {photos.map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === idx}
              aria-label={`Photo ${i + 1}`}
              className={`cf-dot${i === idx ? ' is-active' : ''}`}
              onClick={() => setIdx(i)}
            />
          ))}
        </div>
        <button type="button" className="cf-arrow" onClick={() => go(1)} aria-label="Next photo">
          →
        </button>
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
    <AgentSection id="gallery" word="Moments">
      <ImageTrail images={photos}>
        <SectionLabel>Gallery</SectionLabel>
        <h2 className="font-fraunces section-title" data-agent="h2.title">
          <WordReveal text={'Moments that\nmattered.'} />
        </h2>
        <p className="trail-hint font-mono" aria-hidden="true">move your cursor through here</p>
      </ImageTrail>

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
