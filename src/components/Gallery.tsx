'use client'

import { useCallback, useRef, useState } from 'react'
import { motion } from 'framer-motion'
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

const items = [...photos, ...photos]

// Must match `.gallery-slider .list .item` in globals.css.
const ITEM_WIDTH = 260
const ITEM_HEIGHT = 320

/** Tells the CSS how wide the whole photo is at card height, so hover can reveal all of it. */
function measure(img: HTMLImageElement) {
  const item = img.parentElement
  if (!item || !img.naturalWidth || !img.naturalHeight) return
  const fullWidth = Math.round((img.naturalWidth / img.naturalHeight) * ITEM_HEIGHT)
  item.style.setProperty('--full', `${fullWidth}px`)
  item.classList.toggle('is-tall', fullWidth < ITEM_WIDTH)
}

function GalleryImage({ src, alt }: { src: string; alt: string }) {
  // Cached images can finish loading before React attaches onLoad, so check `complete` too.
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete) measure(img)
  }, [])

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} src={src} alt={alt} onLoad={e => measure(e.currentTarget)} />
  )
}

function Reel() {
  return (
    <div className="gallery-slider">
      <div className="list">
        {items.map((src, i) => (
          <div key={i} className="item">
            <GalleryImage src={src} alt={`Gallery photo ${(i % photos.length) + 1}`} />
          </div>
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
  const [view, setView] = useState<'reel' | 'scrapbook'>('reel')

  return (
    <section id="gallery" className="site-section">
      <SectionLabel>Gallery</SectionLabel>

      <h2
        className="font-fraunces"
        style={{
          fontSize: 'clamp(1.8rem, 4vw, 2.6rem)', fontWeight: 400,
          lineHeight: 1.1, letterSpacing: '-.02em',
          color: 'var(--text)', marginBottom: 24,
        }}
      >
        <WordReveal text={"Moments that\nmattered."} delay={0.07} />
      </h2>

      <div className="flow-tabs" role="tablist" aria-label="Gallery view" style={{ marginBottom: 28 }}>
        {(['reel', 'scrapbook'] as const).map(v => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            className={`flow-tab${view === v ? ' is-active' : ''}`}
            onClick={() => setView(v)}
          >
            {view === v && <motion.span layoutId="gallery-view-pill" className="flow-tab-pill" />}
            <span style={{ position: 'relative' }}>{v === 'reel' ? 'Reel' : 'Scrapbook'}</span>
          </button>
        ))}
      </div>

      {view === 'scrapbook' ? <Scrapbook /> : <Reel />}
    </section>
  )
}
