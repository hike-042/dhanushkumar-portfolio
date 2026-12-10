'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/**
 * "Agent build", site-wide.
 *
 * A small crew of AI agents (named after the HR workflows I automate) draws
 * design-tool selection boxes around each element marked `data-agent="<label>"`
 * inside the container and "ships" it, so the page assembles itself as you
 * scroll. Each element is built when it scrolls into view; anything already
 * scrolled past is shown straight away. OS reduced motion skips it entirely.
 *
 * Each element builds according to its kind: headings and copy type in,
 * cards are drawn as a wireframe and then filled, photos develop like a print.
 */

type Kind = 'text' | 'card' | 'media'

const kindOf = (el: HTMLElement): Kind => {
  const tag = el.tagName
  const label = el.dataset.agent ?? ''
  if (/^(H[1-6]|P|SPAN|BLOCKQUOTE)$/.test(tag) || /^(h[1-6]|p|span)\./.test(label)) return 'text'
  if (/^(IMG|SVG|FIGURE|PICTURE|CANVAS)$/i.test(tag)) return 'media'
  const imgs = el.querySelectorAll('img').length
  if (imgs && (el.textContent ?? '').trim().length < 60) return 'media'
  return 'card'
}

const AGENTS = [
  { id: 'sourcer', name: 'Sourcer', color: '#a78bfa' },
  { id: 'screener', name: 'Screener', color: '#38bdf8' },
  { id: 'scheduler', name: 'Scheduler', color: '#f5b84a' },
  { id: 'onboarder', name: 'Onboarder', color: '#f472b6' },
] as const

const TRAVEL = 340 // ms for a cursor to reach its target
const SHIP = 240 // ms the box is shown before a text element appears
const SHIP_WIRE = 480 // cards and photos show a wireframe / undeveloped print for longer
const BOX_LINGER = 650 // ms a box stays after its element appears

interface Box {
  key: string
  x: number
  y: number
  w: number
  h: number
  label: string
  color: string
}

interface Cursor {
  x: number
  y: number
  visible: boolean
}

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]

interface Props {
  containerRef: React.RefObject<HTMLElement | null>
  /** wait for the page-intro curtain before starting (hero only) */
  waitForIntro?: boolean
  /** show the blueprint grid while building (hero only) */
  grid?: boolean
}

export default function AgentBuild({ containerRef, waitForIntro = false, grid = false }: Props) {
  const [boxes, setBoxes] = useState<Box[]>([])
  const [cursors, setCursors] = useState<Cursor[]>(() => AGENTS.map(() => ({ x: -60, y: -60, visible: false })))
  const [busy, setBusy] = useState(false)
  // Phones: stacked layouts put many blocks in a row, so the build starts
  // before a block scrolls in and runs at double speed. Nothing waits empty.
  const [k] = useState(() => (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px), (pointer: coarse)').matches ? 0.5 : 1))

  useEffect(() => {
    const root = containerRef.current
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-agent]')).sort(
      (a, b) => Number(a.dataset.agentOrder ?? 99) - Number(b.dataset.agentOrder ?? 99),
    )
    if (!targets.length) return

    root.classList.add('is-agent-building')
    targets.forEach(el => {
      el.removeAttribute('data-built')
      if (!el.dataset.agentKind) el.dataset.agentKind = kindOf(el)
    })

    const timers: number[] = []
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
    const queue: HTMLElement[] = []
    const queued = new Set<HTMLElement>()
    let left = targets.length
    let nextAgent = 0
    let pumping = false
    let idleTimer = 0
    let io: IntersectionObserver | null = null

    const reveal = (el: HTMLElement) => {
      if (el.hasAttribute('data-built')) return
      el.removeAttribute('data-agent-phase')
      el.setAttribute('data-built', 'true')
      el.dispatchEvent(new Event('agent-built'))
      left -= 1
      if (left <= 0) {
        // everything shipped: stop hiding, so later re-renders never vanish
        later(() => root.classList.remove('is-agent-building'), 500)
        io?.disconnect()
      }
    }

    const goIdle = () => {
      setBusy(false)
      setCursors(cs => cs.map(c => ({ ...c, y: c.y - 30, visible: false })))
    }

    const build = (el: HTMLElement) => {
      const base = root.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      // Scrolled past already (fast scroll, jump links): just show it.
      if (r.bottom < 0) return reveal(el)
      const agentIdx = nextAgent++ % AGENTS.length
      const agent = AGENTS[agentIdx]
      const box: Box = {
        key: `${el.dataset.agent}-${Math.round(r.top)}-${agentIdx}`,
        x: r.left - base.left,
        // hidden elements sit a few px low (CSS translate); box the resting spot
        y: r.top - base.top - (el.dataset.agentKind === 'text' ? 4 : 10),
        w: r.width,
        h: r.height,
        label: `${el.dataset.agent} ${Math.round(r.width)}×${Math.round(r.height)}`,
        color: agent.color,
      }
      setBusy(true)
      setCursors(cs =>
        cs.map((c, ci) => {
          if (ci !== agentIdx) return c
          const to = { x: box.x + Math.min(box.w * 0.72, box.w - 14), y: box.y + Math.min(box.h * 0.4, 60), visible: true }
          // first appearance: enter from the nearest side instead of from (−60, −60)
          if (!c.visible) return { ...to, x: to.x + (agentIdx % 2 ? 90 : -90), y: to.y + 50 }
          return to
        }),
      )
      // second frame of the flight when the cursor just appeared
      later(() => {
        setCursors(cs =>
          cs.map((c, ci) => (ci === agentIdx ? { x: box.x + Math.min(box.w * 0.72, box.w - 14), y: box.y + Math.min(box.h * 0.4, 60), visible: true } : c)),
        )
      }, 30)
      const wire = el.dataset.agentKind !== 'text'
      const ship = wire ? SHIP_WIRE : SHIP
      later(() => {
        setBoxes(bs => [...bs, box])
        if (wire && !el.hasAttribute('data-built')) el.setAttribute('data-agent-phase', 'wire')
      }, TRAVEL * k)
      later(() => reveal(el), (TRAVEL + ship) * k)
      later(() => setBoxes(bs => bs.filter(b => b.key !== box.key)), (TRAVEL + ship) * k + BOX_LINGER)
    }

    const pump = () => {
      const el = queue.shift()
      if (!el) {
        pumping = false
        window.clearTimeout(idleTimer)
        idleTimer = window.setTimeout(goIdle, 900)
        return
      }
      pumping = true
      window.clearTimeout(idleTimer)
      build(el)
      // a backlog (fast scroll) drains faster so nothing waits long
      const gap = queue.length > 4 ? 90 : queue.length > 1 ? 170 : 240
      later(pump, gap * k)
    }

    const start = () => {
      io = new IntersectionObserver(
        entries => {
          const fresh = entries
            .filter(e => e.isIntersecting && !queued.has(e.target as HTMLElement))
            .map(e => e.target as HTMLElement)
            .sort((a, b) => targets.indexOf(a) - targets.indexOf(b))
          fresh.forEach(el => {
            queued.add(el)
            io?.unobserve(el)
            queue.push(el)
          })
          if (fresh.length && !pumping) pump()
        },
        { rootMargin: k < 1 ? '0px 0px 30% 0px' : '0px 0px -12% 0px', threshold: 0.01 },
      )
      targets.forEach(el => io!.observe(el))
    }

    // the loader is on screen at hydration when it is going to play
    const introActive = waitForIntro && !!document.querySelector('.pi2')
    // With the loader up, start as its shutters lift (with a fallback).
    let started = false
    const begin = () => {
      if (started) return
      started = true
      start()
    }
    const onIntro = () => later(begin, 250)
    if (introActive) window.addEventListener('intro-leave', onIntro)
    const startTimer = window.setTimeout(begin, introActive ? 10000 : waitForIntro ? 350 : 0)

    return () => {
      window.clearTimeout(startTimer)
      window.removeEventListener('intro-leave', onIntro)
      window.clearTimeout(idleTimer)
      timers.forEach(t => window.clearTimeout(t))
      io?.disconnect()
      root.classList.remove('is-agent-building')
      targets.forEach(el => {
        el.removeAttribute('data-agent-phase')
        el.setAttribute('data-built', 'true')
      })
    }
  }, [containerRef, waitForIntro, k])

  return (
    <div className="agent-layer" aria-hidden="true">
      {grid && (
        <motion.div
          className="agent-grid"
          initial={false}
          animate={{ opacity: busy ? 1 : 0 }}
          transition={{ duration: 0.5, ease }}
        />
      )}

      <AnimatePresence>
        {boxes.map(b => (
          <motion.div
            key={b.key}
            className="agent-box"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.35 } }}
            transition={{ duration: 0.22, ease }}
            style={{ left: b.x - 4, top: b.y - 4, width: b.w + 8, height: b.h + 8, ['--agent' as string]: b.color }}
          >
            <span className="agent-box-label font-mono">{b.label}</span>
            <i className="h tl" />
            <i className="h tr" />
            <i className="h bl" />
            <i className="h br" />
          </motion.div>
        ))}
      </AnimatePresence>

      {AGENTS.map((a, i) => (
        <motion.div
          key={a.id}
          className="agent-cursor"
          initial={false}
          animate={{ x: cursors[i].x, y: cursors[i].y, opacity: cursors[i].visible ? 1 : 0 }}
          transition={{
            x: { duration: (TRAVEL * k) / 1000, ease },
            y: { duration: (TRAVEL * k) / 1000, ease },
            opacity: { duration: 0.2 },
          }}
          style={{ ['--agent' as string]: a.color }}
        >
          <svg width="16" height="18" viewBox="0 0 16 18">
            <path d="M1 1 L1 15 L5 11 L8 17 L10.5 16 L7.5 10 L13 10 Z" fill="var(--agent)" stroke="#0a0a0a" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
          <span className="agent-cursor-name">{a.name}</span>
        </motion.div>
      ))}
    </div>
  )
}
