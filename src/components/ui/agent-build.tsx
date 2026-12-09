'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMotionPaused } from './motion-pause'

/**
 * "Agent build" hero intro.
 *
 * A small crew of AI agents (named after the HR workflows I automate) flies in,
 * draws design-tool selection boxes around each hero element and assembles the
 * hero piece by piece. Every element marked with `data-agent="<label>"` inside
 * the container is hidden first and revealed when an agent "ships" it.
 *
 * Runs once per session (after the page intro curtain), can be replayed with
 * the Rebuild button, and is skipped entirely for prefers-reduced-motion.
 */

const AGENTS = [
  { id: 'sourcer', name: 'Sourcer', color: '#a78bfa' },
  { id: 'screener', name: 'Screener', color: '#38bdf8' },
  { id: 'scheduler', name: 'Scheduler', color: '#f5b84a' },
  { id: 'onboarder', name: 'Onboarder', color: '#f472b6' },
] as const

const STEP_GAP = 260 // ms between task hand-outs
const TRAVEL = 340 // ms for a cursor to reach its target
const SHIP = 260 // ms the box is shown before the element appears
const SESSION_KEY = 'arco-agent-built'

type Phase = 'idle' | 'pending' | 'building' | 'done'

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

function offscreenStart(i: number, W: number, H: number): Cursor {
  const spots = [
    { x: -40, y: H * 0.25 },
    { x: W + 40, y: H * 0.15 },
    { x: W * 0.3, y: H + 40 },
    { x: W + 40, y: H * 0.75 },
  ]
  return { ...spots[i % spots.length], visible: false }
}

export default function AgentBuild({ containerRef }: { containerRef: React.RefObject<HTMLElement | null> }) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [boxes, setBoxes] = useState<Box[]>([])
  const [cursors, setCursors] = useState<Cursor[]>(() => AGENTS.map(() => ({ x: -60, y: -60, visible: false })))
  const [elapsed, setElapsed] = useState<number | null>(null)
  const [reduced, setReduced] = useState(false)
  const timers = useRef<number[]>([])
  const paused = useMotionPaused()

  const clearTimers = () => {
    timers.current.forEach(t => window.clearTimeout(t))
    timers.current = []
  }
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  // Hide/show the targets by toggling a class + data attribute on the container.
  useEffect(() => {
    const root = containerRef.current
    if (!root) return
    const hiding = phase === 'pending' || phase === 'building'
    root.classList.toggle('is-agent-building', hiding)
    if (phase === 'pending') {
      root.querySelectorAll<HTMLElement>('[data-agent]').forEach(el => el.removeAttribute('data-built'))
    }
  }, [phase, containerRef])

  const run = useCallback(() => {
    const root = containerRef.current
    if (!root) return
    clearTimers()
    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-agent]')).sort(
      (a, b) => Number(a.dataset.agentOrder ?? 99) - Number(b.dataset.agentOrder ?? 99),
    )
    const base = root.getBoundingClientRect()
    const W = base.width
    const H = base.height
    const started = performance.now()

    setPhase('building')
    setBoxes([])
    setElapsed(null)
    setCursors(AGENTS.map((_, i) => offscreenStart(i, W, H)))

    targets.forEach((el, i) => {
      const agentIdx = i % AGENTS.length
      const agent = AGENTS[agentIdx]
      const at = 120 + i * STEP_GAP

      later(() => {
        const r = el.getBoundingClientRect()
        const box: Box = {
          key: `${i}-${el.dataset.agent}`,
          x: r.left - base.left,
          y: r.top - base.top,
          w: r.width,
          h: r.height,
          label: `${el.dataset.agent} ${Math.round(r.width)}×${Math.round(r.height)}`,
          color: agent.color,
        }
        // Fly the agent's cursor to just inside the element's top-right area.
        setCursors(cs =>
          cs.map((c, ci) =>
            ci === agentIdx ? { x: box.x + Math.min(box.w * 0.72, box.w - 14), y: box.y + Math.min(box.h * 0.4, 60), visible: true } : c,
          ),
        )
        later(() => setBoxes(bs => [...bs, box]), TRAVEL)
        later(() => {
          el.setAttribute('data-built', 'true')
          el.dispatchEvent(new Event('agent-built'))
        }, TRAVEL + SHIP)
      }, at)
    })

    const end = 120 + targets.length * STEP_GAP + TRAVEL + SHIP + 250
    later(() => {
      setElapsed((performance.now() - started) / 1000)
      setPhase('done')
      setCursors(cs => cs.map((c, i) => ({ ...offscreenStart(i, W, H), visible: false, x: c.x + (i % 2 ? 60 : -60), y: c.y - 40 })))
    }, end)
    later(() => setBoxes([]), end + 700)
    try {
      sessionStorage.setItem(SESSION_KEY, '1')
    } catch {}
  }, [containerRef])

  // First visit in a session: build under the intro curtain, start as it lifts.
  useEffect(() => {
    // Paused motion counts as reduced motion for the automatic run.
    const prefersReduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('motion-paused')
    let alreadyBuilt = false
    let introSeen = false
    try {
      alreadyBuilt = !!sessionStorage.getItem(SESSION_KEY)
      introSeen = !!sessionStorage.getItem('arco-intro-seen')
    } catch {}

    const frame = requestAnimationFrame(() => {
      setReduced(prefersReduced)
      if (prefersReduced || alreadyBuilt) {
        setPhase('done')
        return
      }
      setPhase('pending')
    })
    if (prefersReduced || alreadyBuilt) return () => cancelAnimationFrame(frame)

    const t = window.setTimeout(run, introSeen ? 350 : 2300)
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(t)
      clearTimers()
    }
  }, [run])

  const replay = () => {
    clearTimers()
    setPhase('pending')
    timers.current.push(window.setTimeout(run, 180))
  }

  const building = phase === 'building' || phase === 'pending'

  return (
    <>
      {/* Canvas grid + boxes + cursors */}
      <div className="agent-layer" aria-hidden="true">
        <motion.div
          className="agent-grid"
          initial={false}
          animate={{ opacity: building ? 1 : 0 }}
          transition={{ duration: 0.5, ease }}
        />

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
              x: { duration: TRAVEL / 1000, ease },
              y: { duration: TRAVEL / 1000, ease },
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

      {/* Status / replay pill */}
      {!reduced && !paused && phase !== 'idle' && (
        <div className="agent-status">
          <AnimatePresence mode="wait" initial={false}>
            {building ? (
              <motion.span
                key="building"
                className="agent-status-pill glass font-mono"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease }}
              >
                <span className="agent-spinner" /> 4 agents building<span className="agent-status-long"> this page</span>…
              </motion.span>
            ) : (
              <motion.button
                key="done"
                type="button"
                className="agent-status-pill agent-replay glass font-mono"
                onClick={replay}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease }}
                title="Watch the agents build this hero again"
              >
                {elapsed !== null ? <span style={{ color: '#22c55e' }}>✓ built in {elapsed.toFixed(1)}s</span> : <span>agent build</span>}
                <span className="agent-replay-cta">↻ Rebuild</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      )}
    </>
  )
}
