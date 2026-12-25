'use client'

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

/*
 * Loader, once per browser session (a script in layout.tsx marks <html> with
 * intro-seen before first paint on later loads, and CSS hides the loader).
 *
 * Progress is real: the display fonts, the images on the first screen and
 * the window load event each count towards it, and a status line says what
 * is loading. The counter eases towards that progress (never faster than a
 * short minimum, never stuck longer than a timeout). A particle field
 * assembles into the name as loading advances; at 100% the real lettering
 * sharpens in, then the screen lifts away in staggered shutters and the
 * page's agent build starts.
 */

const MIN_MS = 600 // never flash: the counter can't outrun this
const EASE_MS = 130 // counter smoothing; it needs about 4.6x this, so keep it within MIN_MS
const MAX_MS = 8000 // never stuck: give up waiting and continue
const HOLD_MS = 200 // show the finished title card before leaving
const LEAVE_MS = 1300 // curtain: seam draws, halves part, page settles

type Phase = 'ssr' | 'play' | 'leave' | 'done'

interface P {
  sx: number
  sy: number
  tx: number
  ty: number
  order: number
  swirl: number
  size: number
}

const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x))

export default function PageIntro() {
  const [phase, setPhase] = useState<Phase>('ssr')
  const [pct, setPct] = useState(0)
  const [status, setStatus] = useState('starting')
  const [formed, setFormed] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const nameRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const html = document.documentElement
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || html.classList.contains('intro-seen')) {
      requestAnimationFrame(() => {
        // remove the loader first, then release the build crew waiting on it
        flushSync(() => setPhase('done'))
        window.dispatchEvent(new Event('intro-leave'))
      })
      return
    }

    html.classList.add('is-loading')
    let cancelled = false
    let raf = 0
    const timers: number[] = []

    /* ── real progress ── */
    const firstScreenImages = Array.from(document.images).filter(img => {
      if (img.loading === 'lazy') return false
      const r = img.getBoundingClientRect()
      return r.top < window.innerHeight * 1.2
    })
    let fontsDone = false
    let pageDone = document.readyState === 'complete'
    let imgsDone = firstScreenImages.filter(i => i.complete).length
    const total = 2 + firstScreenImages.length
    const progress = () => ((fontsDone ? 1 : 0) + (pageDone ? 1 : 0) + imgsDone) / total
    const describe = () => {
      if (!fontsDone) return 'loading fonts'
      if (imgsDone < firstScreenImages.length) return `loading images ${imgsDone}/${firstScreenImages.length}`
      if (!pageDone) return 'loading page'
      return 'ready'
    }

    const fontsReady = document.fonts?.ready ?? Promise.resolve()
    fontsReady.then(() => {
      fontsDone = true
    })
    firstScreenImages.forEach(img => {
      if (img.complete) return
      const done = () => {
        imgsDone += 1
      }
      img.addEventListener('load', done, { once: true })
      img.addEventListener('error', done, { once: true })
    })
    const onLoad = () => {
      pageDone = true
    }
    window.addEventListener('load', onLoad)

    /* ── particles: sample the name once its font is in ── */
    const canvas = canvasRef.current
    const nameEl = nameRef.current
    const ctx = canvas?.getContext('2d')
    let pts: P[] = []
    let W = 0
    let H = 0

    const sample = () => {
      if (!canvas || !ctx || !nameEl) return
      W = window.innerWidth
      H = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = W * dpr
      canvas.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const rect = nameEl.getBoundingClientRect()
      const cs = getComputedStyle(nameEl)
      const off = document.createElement('canvas')
      off.width = W
      off.height = H
      const o = off.getContext('2d')!
      const fs = parseFloat(cs.fontSize)
      o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const ls = parseFloat(cs.letterSpacing)
      if (!Number.isNaN(ls) && 'letterSpacing' in o) (o as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${ls}px`
      o.textAlign = 'center'
      o.textBaseline = 'alphabetic'
      o.fillStyle = '#fff'
      // with line-height: 1 the font's content box is centred in the line box
      const m = o.measureText('Dhanush.')
      const A = m.fontBoundingBoxAscent || fs * 0.8
      const D = m.fontBoundingBoxDescent || fs * 0.2
      const baseline = rect.top + (rect.height - (A + D)) / 2 + A
      o.fillText('Dhanush.', rect.left + rect.width / 2 - (Number.isNaN(ls) ? 0 : ls / 2), baseline)
      const data = o.getImageData(0, 0, W, H).data
      const gap = Math.max(2, Math.round(fs / (W < 640 ? 18 : 28)))
      const cx = W / 2
      const cy = H / 2
      const reach = Math.hypot(W, H) * 0.6
      pts = []
      for (let y = 0; y < H; y += gap) {
        for (let x = 0; x < W; x += gap) {
          if (data[(y * W + x) * 4 + 3] > 128) {
            const a = Math.random() * Math.PI * 2
            const r = reach * (0.35 + Math.random() * 0.65)
            pts.push({
              sx: cx + Math.cos(a) * r,
              sy: cy + Math.sin(a) * r,
              tx: x,
              ty: y,
              // the share of loading this particle waits for (left letters first)
              order: Math.min(0.7, Math.random() * 0.45 + (x / W) * 0.3),
              swirl: (Math.random() - 0.5) * 2.4,
              size: Math.random() < 0.15 ? 2 : 1.4,
            })
          }
        }
      }
    }

    const draw = (p01: number, t: number) => {
      if (!ctx) return
      ctx.clearRect(0, 0, W, H)
      for (const p of pts) {
        // each particle travels while loading moves through its window
        const k = Math.min(1, Math.max(0, (p01 - p.order) / 0.3))
        const e = easeOutExpo(k)
        const dx = p.sx - p.tx
        const dy = p.sy - p.ty
        // a slow drift while waiting, so the field stays alive if loading stalls
        const ang = (p.swirl + Math.sin(t / 900 + p.order * 9) * 0.15) * (1 - e)
        const cos = Math.cos(ang)
        const sin = Math.sin(ang)
        const x = p.tx + (dx * cos - dy * sin) * (1 - e)
        const y = p.ty + (dx * sin + dy * cos) * (1 - e)
        const glow = 0.3 + 0.7 * e
        ctx.fillStyle = e > 0.92 ? `rgba(240,239,236,${glow})` : `rgba(61,186,126,${glow})`
        ctx.fillRect(x, y, p.size, p.size)
      }
    }

    /* ── loop ── */
    const start = performance.now()
    let shown = 0
    let finishedAt = 0
    let lastStatus = ''
    let last = start
    const frame = (now: number) => {
      if (cancelled) return
      const t = now - start
      const dt = Math.min(100, now - last)
      last = now
      const timedOut = t > MAX_MS
      const target = timedOut ? 1 : progress()
      // ease towards real progress (frame-rate independent), never ahead of the minimum time
      shown += (target - shown) * (1 - Math.exp(-dt / EASE_MS))
      if (target === 1 && 1 - shown < 0.01) shown = 1
      const p01 = Math.min(shown, t / MIN_MS)
      draw(p01, t)
      setPct(Math.round(p01 * 100))
      const s = timedOut ? 'ready' : describe()
      if (s !== lastStatus) {
        lastStatus = s
        setStatus(s)
      }

      if (p01 >= 1 && !finishedAt) {
        finishedAt = now
        setFormed(true)
      }
      if (finishedAt && now - finishedAt > HOLD_MS) {
        setPhase('leave')
        try {
          sessionStorage.setItem('intro-seen', '1')
        } catch {
          // storage blocked: the intro just plays again next time
        }
        // the page behind settles from zoomed-and-dim as the curtain parts
        html.classList.add('is-revealing')
        html.classList.remove('is-loading')
        // the page's build crew starts as the curtain opens
        window.dispatchEvent(new Event('intro-leave'))
        timers.push(
          window.setTimeout(() => {
            setPhase('done')
            html.classList.remove('is-revealing')
          }, LEAVE_MS),
        )
        return
      }
      raf = requestAnimationFrame(frame)
    }

    requestAnimationFrame(() => setPhase('play'))
    // sample once the display font is in (or after a short wait), then run
    Promise.race([fontsReady, new Promise(r => setTimeout(r, 700))]).then(() => {
      if (cancelled) return
      sample()
      raf = requestAnimationFrame(frame)
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      timers.forEach(t => window.clearTimeout(t))
      window.removeEventListener('load', onLoad)
      html.classList.remove('is-loading')
      html.classList.remove('is-revealing')
    }
  }, [])

  if (phase === 'done') return null

  return (
    <div
      className={`pi2 is-${phase}`}
      role="progressbar"
      aria-label="Loading portfolio"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
    >
      <div className="pi2-curtain" aria-hidden="true">
        <span className="pi2-half is-l" />
        <span className="pi2-half is-r" />
        <i className="pi2-seam" />
      </div>

      <div className="pi2-content" aria-hidden="true">
        <canvas ref={canvasRef} className={`pi2-canvas${formed ? ' is-formed' : ''}`} />

        <div className="pi2-meta font-mono">
          <span>Dhanush Kumar R</span>
          <span>Bengaluru, IN</span>
        </div>

        <div className="pi2-center">
          <div ref={nameRef} className={`pi2-name font-fraunces${formed ? ' is-on' : ''}`}>
            Dhanush<span>.</span>
          </div>
          <p className={`pi2-tag${formed ? ' is-on' : ''}`}>
            <span>AI Automation Engineer</span>
            <i />
            <span>Engineer by degree, people person by choice</span>
          </p>
        </div>

        <div className="pi2-foot">
          <span className="pi2-label font-mono">
            <i className={status === 'ready' ? 'is-ready' : undefined} />
            {status === 'ready' ? 'ready' : `${status}…`}
          </span>
          <span className="pi2-line">
            <i style={{ transform: `scaleX(${pct / 100})` }} />
          </span>
          <span className="pi2-count font-fraunces">{String(pct).padStart(3, '0')}</span>
        </div>
      </div>
    </div>
  )
}
