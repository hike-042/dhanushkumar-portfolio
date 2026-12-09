'use client'

import { useEffect, useRef, useState } from 'react'

/*
 * Intro, once per session: a particle field swirls in and assembles into
 * the name, the real lettering sharpens in with a glint, a counter runs to
 * 100, and the screen lifts away in staggered shutters.
 */

const PLAY_MS = 2300 // particles + counter
const LEAVE_MS = 1000 // shutters
const SHUTTERS = 6

type Phase = 'ssr' | 'play' | 'leave' | 'done'

interface P {
  sx: number
  sy: number
  tx: number
  ty: number
  delay: number
  dur: number
  swirl: number
  size: number
}

const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x))

export default function PageIntro() {
  const [phase, setPhase] = useState<Phase>('ssr')
  const [pct, setPct] = useState(0)
  const [formed, setFormed] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const nameRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let seen = false
    try {
      seen = !!sessionStorage.getItem('arco-intro-seen')
    } catch {}
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const markSeen = () => {
      try {
        sessionStorage.setItem('arco-intro-seen', '1')
      } catch {}
    }
    if (seen || reduced) {
      if (reduced) markSeen()
      requestAnimationFrame(() => setPhase('done'))
      return
    }

    const canvas = canvasRef.current
    const nameEl = nameRef.current
    const ctx = canvas?.getContext('2d')
    let raf = 0
    const timers: number[] = []
    let cancelled = false

    const run = () => {
      if (cancelled || !canvas || !ctx || !nameEl) return
      const W = window.innerWidth
      const H = window.innerHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = W * dpr
      canvas.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Sample the name's pixels where the real lettering sits.
      const rect = nameEl.getBoundingClientRect()
      const cs = getComputedStyle(nameEl)
      const off = document.createElement('canvas')
      off.width = W
      off.height = H
      const o = off.getContext('2d')!
      const fs = parseFloat(cs.fontSize)
      o.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      // match the CSS letter-spacing where the browser supports it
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
      const pts: P[] = []
      const cx = W / 2
      const cy = H / 2
      const reach = Math.hypot(W, H) * 0.6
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
              delay: Math.random() * 220 + (x / W) * 160,
              dur: 720 + Math.random() * 260,
              swirl: (Math.random() - 0.5) * 2.4,
              size: Math.random() < 0.15 ? 2 : 1.4,
            })
          }
        }
      }

      const start = performance.now()
      let formedSet = false
      const frame = (now: number) => {
        const t = now - start
        ctx.clearRect(0, 0, W, H)
        let settled = 0
        for (const p of pts) {
          const k = Math.min(1, Math.max(0, (t - p.delay) / p.dur))
          const e = easeOutExpo(k)
          if (k >= 1) settled++
          // swirl: travel round the centre while closing in
          const dx = p.sx - p.tx
          const dy = p.sy - p.ty
          const ang = p.swirl * (1 - e)
          const cos = Math.cos(ang)
          const sin = Math.sin(ang)
          const rx = (dx * cos - dy * sin) * (1 - e)
          const ry = (dx * sin + dy * cos) * (1 - e)
          const x = p.tx + rx
          const y = p.ty + ry
          const glow = 0.35 + 0.65 * e
          ctx.fillStyle = e > 0.92 ? `rgba(240,239,236,${glow})` : `rgba(61,186,126,${glow})`
          ctx.fillRect(x, y, p.size, p.size)
        }
        setPct(Math.min(100, Math.round((t / PLAY_MS) * 100)))
        if (!formedSet && settled > pts.length * 0.9) {
          formedSet = true
          setFormed(true)
        }
        if (t < PLAY_MS) raf = requestAnimationFrame(frame)
        else {
          setPct(100)
          setFormed(true)
          setPhase('leave')
          markSeen()
          // the hero's build crew starts as the shutters lift
          window.dispatchEvent(new Event('intro-leave'))
          timers.push(window.setTimeout(() => setPhase('done'), LEAVE_MS))
        }
      }
      raf = requestAnimationFrame(frame)
    }

    requestAnimationFrame(() => setPhase('play'))
    // wait for the display font so the sampled letters match the real ones
    const fontsReady = document.fonts?.ready ?? Promise.resolve()
    Promise.race([fontsReady, new Promise(r => setTimeout(r, 600))]).then(() => requestAnimationFrame(run))

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      timers.forEach(t => window.clearTimeout(t))
    }
  }, [])

  if (phase === 'done') return null

  return (
    <div className={`pi2 is-${phase}`} aria-hidden="true">
      <div className="pi2-shutters">
        {Array.from({ length: SHUTTERS }, (_, i) => (
          <span key={i} style={{ transitionDelay: `${i * 55}ms` }} />
        ))}
      </div>

      <div className="pi2-content">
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
          <span className="pi2-label font-mono">portfolio · 2026</span>
          <span className="pi2-line">
            <i style={{ transform: `scaleX(${pct / 100})` }} />
          </span>
          <span className="pi2-count font-fraunces">{String(pct).padStart(3, '0')}</span>
        </div>
      </div>
    </div>
  )
}
