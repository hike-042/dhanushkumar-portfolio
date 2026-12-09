'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/*
 * Intro: an "agent boot" sequence, once per session.
 * The name decodes out of random glyphs, a short log boots the portfolio and
 * spawns the same four agents that build the page, their cursors fly in and
 * box the name, and the curtain lifts into the hero. Everything is derived
 * from one clock (elapsed ms), so it stays in step and renders the same on
 * the server.
 */

const CURTAIN = [0.76, 0, 0.24, 1] as const
const ease = [0.22, 1, 0.36, 1] as const
const DURATION = 2100
const NAME = 'Dhanush'
const GLYPHS = '01<>/{}[]#$%&*+=?ABCDEFGHJKLMNPQRSTUVWXYZ'

const AGENTS = [
  { name: 'Sourcer', color: '#a78bfa', from: [-46, -40] },
  { name: 'Screener', color: '#38bdf8', from: [46, -40] },
  { name: 'Scheduler', color: '#f5b84a', from: [-46, 40] },
  { name: 'Onboarder', color: '#f472b6', from: [46, 40] },
]

const LOG: { at: number; text: React.ReactNode }[] = [
  { at: 120, text: <><b className="pi-c">$</b> boot portfolio --user dhanush</> },
  { at: 420, text: <><b className="pi-ok">✓</b> load profile <em>CSE + MBA-HR · AI automation</em></> },
  {
    at: 720,
    text: (
      <>
        <b className="pi-ok">✓</b> spawn agents{' '}
        {AGENTS.map(a => (
          <i key={a.name} className="pi-dot" style={{ background: a.color }} />
        ))}
        <em>×4</em>
      </>
    ),
  },
  { at: 1020, text: <><b className="pi-ok">✓</b> wire workflows <em>ats · sourcing · content</em></> },
  { at: 1320, text: <><b className="pi-ok">✓</b> compile 9 sections</> },
  { at: 1620, text: <><b className="pi-c">→</b> handing over to the build crew…</> },
]

// deterministic "random" glyph, so server and client agree
const glyph = (i: number, frame: number) => GLYPHS[(i * 7 + frame * 13 + ((i * frame) % 5)) % GLYPHS.length]

export default function PageIntro() {
  const [show, setShow] = useState<boolean | null>(null)
  const [t, setT] = useState(0)

  useEffect(() => {
    let seen = false
    try {
      seen = !!sessionStorage.getItem('arco-intro-seen')
    } catch {}
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (seen || reduced) {
      requestAnimationFrame(() => setShow(false))
      if (reduced) {
        try {
          sessionStorage.setItem('arco-intro-seen', '1')
        } catch {}
      }
      return
    }

    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const e = now - start
      setT(Math.min(e, DURATION))
      if (e < DURATION) raf = requestAnimationFrame(tick)
      else {
        setShow(false)
        try {
          sessionStorage.setItem('arco-intro-seen', '1')
        } catch {}
      }
    }
    raf = requestAnimationFrame(tick)
    requestAnimationFrame(() => setShow(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  const frame = Math.floor(t / 45)
  const name = NAME.split('').map((ch, i) => {
    const lock = 260 + i * 90 // each letter settles in turn
    return t >= lock ? { ch, done: true } : { ch: t < 60 ? ' ' : glyph(i, frame), done: false }
  })
  const pct = Math.min(100, Math.round((t / (DURATION - 150)) * 100))
  const boxed = t > 1150

  return (
    <AnimatePresence>
      {(show === null || show) && (
        <motion.div
          key="page-intro"
          className="pi"
          initial={{ clipPath: 'inset(0 0 0% 0)' }}
          exit={{ clipPath: 'inset(0 0 100% 0)' }}
          transition={{ duration: 0.8, ease: CURTAIN, delay: 0.05 }}
          aria-hidden="true"
        >
          <span className="pi-grid" />
          <span className="pi-scan" />

          <div className="pi-center">
            <div className="pi-name-wrap">
              <div className="pi-name font-fraunces">
                {name.map((l, i) => (
                  <span key={i} className={l.done ? 'is-done' : 'is-scramble'}>
                    {l.ch}
                  </span>
                ))}
                <span className={`pi-period${t > 260 + NAME.length * 90 ? ' is-on' : ''}`}>.</span>
              </div>

              <AnimatePresence>
                {boxed && (
                  <motion.span
                    className="pi-box"
                    initial={{ opacity: 0, scale: 1.08 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, ease }}
                  >
                    <span className="pi-box-label font-mono">h1.name · shipped</span>
                    <i className="tl" />
                    <i className="tr" />
                    <i className="bl" />
                    <i className="br" />
                  </motion.span>
                )}
              </AnimatePresence>

              {AGENTS.map((a, i) => {
                const arrive = 650 + i * 110
                const here = t > arrive
                return (
                  <motion.span
                    key={a.name}
                    className="pi-cursor"
                    style={{ ['--agent' as string]: a.color }}
                    initial={false}
                    animate={{
                      left: here ? `${[8, 50, 22, 78][i]}%` : `${50 + a.from[0]}%`,
                      top: here ? `${[-34, -34, 104, 104][i]}%` : `${50 + a.from[1] * 3}%`,
                      opacity: t > arrive - 380 ? 1 : 0,
                    }}
                    transition={{ duration: 0.42, ease }}
                  >
                    <svg width="14" height="16" viewBox="0 0 16 18">
                      <path d="M1 1 L1 15 L5 11 L8 17 L10.5 16 L7.5 10 L13 10 Z" fill="var(--agent)" stroke="#0a0a0a" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                    <span>{a.name}</span>
                  </motion.span>
                )
              })}
            </div>

            <p className="pi-sub font-mono">
              Kumar R <span>·</span> AI Automation Engineer <span>·</span> Portfolio
            </p>

            <ol className="pi-log font-mono">
              {LOG.map((l, i) => (
                <li key={i} className={t >= l.at ? 'is-on' : undefined}>
                  {l.text}
                </li>
              ))}
            </ol>
          </div>

          <div className="pi-foot font-mono">
            <span>dhanush@portfolio</span>
            <span className="pi-bar">
              <i style={{ transform: `scaleX(${pct / 100})` }} />
            </span>
            <span className="pi-pct">{String(pct).padStart(3, '0')}%</span>
          </div>

          <span className="pi-corner tl" />
          <span className="pi-corner br" />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
