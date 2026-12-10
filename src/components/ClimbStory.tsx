'use client'

import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import type { ClimbScene } from './story/climb-scene'

/* A pinned, scroll-driven 3D chapter: Dhanush walks to the wall, climbs it
   with bare hands, slips, holds on, and reaches the top. Every beat comes
   from what the rest of the site already says. */

interface Chapter { from: number; to: number; when: string; title: string; line: string; alt: number }

const CHAPTERS: Chapter[] = [
  { from: 0, to: 0.11, when: '2020 – 2024', title: 'Around the fire', line: 'BE in Computer Science at Mepco Schlenk. On the NSS executive committee I organised service drives and rallied volunteers; at the Reader’s Club I kept the books and ran the events. It started with people.', alt: 0 },
  { from: 0.12, to: 0.27, when: '2024', title: 'Someone on belay', line: 'Started an MBA in HR at PES University, Bengaluru. Nobody climbs alone: there’s always someone holding the rope.', alt: 28 },
  { from: 0.28, to: 0.355, when: 'Along the way', title: 'Not every hold held', line: 'Some plans fell through. Some doors stayed shut. The rope held, and I went again.', alt: 20 },
  { from: 0.36, to: 0.445, when: 'Off stage', title: 'In the shadow', line: 'Long stretches nobody saw: learning, practising, working on myself. Not to prove anything to anyone, and not to be accepted. Just to get better.', alt: 21 },
  { from: 0.45, to: 0.585, when: 'Aug – Nov 2025', title: 'Reaching back down', line: 'As a Python TA I ran sessions on loops and logic, mentored students and reviewed their code. You go further pulling someone up with you.', alt: 50 },
  { from: 0.59, to: 0.65, when: '2024 – 2025', title: 'Building the camp', line: 'CXO Talks core team and the PES summits: researching speakers, talking with people, running logistics, attendance and the day itself.', alt: 50 },
  { from: 0.655, to: 0.75, when: 'Nov 2025 – May 2026', title: 'Climbing beside people', line: 'At the Placement Cell I connected recruiters and students; at 4Good.AI I kept workflows and people coordinated.', alt: 73 },
  { from: 0.755, to: 0.855, when: 'May 2026', title: 'Netconnect Global', line: 'Talent acquisition intern. Saw first-hand where recruiters lose hours to repetitive work.', alt: 96 },
  { from: 0.86, to: 0.955, when: 'Jul 2026', title: 'Building the pulley', line: 'Promoted to AI Automation Engineer. Now I build the tools that lift whole TA teams up faster.', alt: 100 },
  { from: 0.96, to: 1.01, when: 'Now', title: 'No flag, just the view', line: 'Nobody up here is proving anything. We sit together, look at the next one, and keep going.', alt: 100 },
]

function altitudeAt(p: number) {
  // piecewise path matching the scene's climb, as % of the wall
  const pts: [number, number][] = [[0, 0], [0.12, 0], [0.28, 28], [0.32, 20], [0.36, 21], [0.46, 21], [0.53, 50], [0.65, 50], [0.75, 73], [0.85, 96], [0.89, 100], [1, 100]]
  for (let i = 1; i < pts.length; i++) {
    const [a, va] = pts[i - 1], [b, vb] = pts[i]
    if (p <= b) return va + (vb - va) * ((p - a) / (b - a || 1))
  }
  return 100
}

export default function ClimbStory() {
  const reduced = useReducedMotion()
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<ClimbScene | null>(null)
  const [p, setP] = useState(0)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  // Build the scene only once the section nears the screen.
  useEffect(() => {
    if (reduced) return
    const section = sectionRef.current
    const canvas = canvasRef.current
    if (!section || !canvas) return
    let disposed = false
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || sceneRef.current) return
      io.disconnect()
      import('./story/climb-scene')
        .then(({ createClimbScene }) => {
          if (disposed) return
          try {
            sceneRef.current = createClimbScene(canvas)
            setReady(true)
          } catch {
            setFailed(true) // no WebGL: the chapter list below still tells the story
          }
        })
        .catch(() => setFailed(true))
    }, { rootMargin: '100% 0px' })
    io.observe(section)
    return () => {
      disposed = true
      io.disconnect()
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [reduced])

  // Scroll → progress.
  useEffect(() => {
    if (reduced) return
    const section = sectionRef.current
    if (!section) return
    let raf = 0
    const layout = () => {
      const vh = window.innerHeight
      const dist = Math.round(Math.min(vh * 6, 5200))
      section.style.height = `${vh + dist}px`
      section.dataset.dist = String(dist)
      sceneRef.current?.resize()
      measure()
    }
    const measure = () => {
      raf = 0
      const dist = Number(section.dataset.dist) || 1
      const v = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / dist))
      sceneRef.current?.setProgress(v)
      setP(prev => (Math.abs(prev - v) > 0.002 || v === 0 || v === 1 ? v : prev))
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(measure) }
    layout()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', layout)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', layout)
      section.style.height = ''
    }
  }, [reduced, ready])

  if (reduced || failed) {
    return (
      <section id="story" className="cs cs-static" aria-labelledby="cs-h">
        <p className="cs-kicker font-mono">The climb</p>
        <h2 id="cs-h" className="cs-static-h">How I got here</h2>
        <ol className="cs-list">
          {CHAPTERS.map(c => (
            <li key={c.title}>
              <span className="font-mono">{c.when}</span>
              <strong>{c.title}</strong>
              <p>{c.line}</p>
            </li>
          ))}
        </ol>
      </section>
    )
  }

  const active = CHAPTERS.findIndex(c => p >= c.from && p < c.to)
  const alt = Math.round(altitudeAt(p))

  return (
    <section ref={sectionRef} id="story" className="cs" aria-labelledby="cs-h">
      <div className="cs-stage">
        <canvas ref={canvasRef} className={`cs-canvas${ready ? ' is-ready' : ''}`} aria-hidden="true" />
        <div className="cs-vignette" aria-hidden="true" />

        <header className={`cs-head${p > 0.04 ? ' is-away' : ''}`}>
          <p className="cs-kicker font-mono">The climb · scroll</p>
          <h2 id="cs-h" className="cs-title">How I got here</h2>
        </header>

        <ol className="cs-cards">
          {CHAPTERS.map((c, i) => (
            <li key={c.title} className={`cs-card${i === active ? ' is-on' : ''}${i === 2 ? ' is-fall' : ''}${i === 3 ? ' is-quiet' : ''}`} aria-current={i === active ? 'step' : undefined}>
              <span className="cs-when font-mono">{c.when}</span>
              <h3 className="cs-card-title">{c.title}</h3>
              <p className="cs-line">{c.line}</p>
            </li>
          ))}
        </ol>

        <div className="cs-meter font-mono" aria-hidden="true">
          <span className="cs-meter-n">{String(alt).padStart(3, '0')}</span>
          <span className="cs-meter-u">% of the wall</span>
          <div className="cs-rail"><i style={{ transform: `scaleY(${alt / 100})` }} />
            {CHAPTERS.slice(0, 9).map(c => <b key={c.title} style={{ bottom: `${c.alt}%` }} className={alt >= c.alt ? 'is-past' : ''} />)}
          </div>
        </div>

        <div className={`cs-hint font-mono${p > 0.02 ? ' is-away' : ''}`} aria-hidden="true">scroll to climb ↓</div>
      </div>
    </section>
  )
}
