'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import useReducedMotionSafe from './use-reduced-motion-safe'

type Ring = 'tech' | 'talent'

interface Tool {
  name: string
  short?: string
  ring: Ring
  use: string
  where: string[]
}

const TOOLS: Tool[] = [
  { name: 'Python', ring: 'tech', use: 'Scripts that parse résumés, clean candidate data and glue APIs together.', where: ['ATS scoring', 'NLP research'] },
  { name: 'n8n', ring: 'tech', use: 'Self-hosted workflows that move candidates between tools without copy-paste.', where: ['Sourcing', 'Content system'] },
  { name: 'Zapier', ring: 'tech', use: 'Quick no-code bridges between forms, sheets, email and the ATS.', where: ['Coordination', 'Alerts'] },
  { name: 'LLM APIs', ring: 'tech', use: 'Prompted models for scoring, summarising and drafting, always with a human check.', where: ['ATS scoring', 'AmourAI'] },
  { name: 'AI Agents', ring: 'tech', use: 'Multi-step agents that plan, call tools and hand off to people at the judgement calls.', where: ['AmourAI', 'NLP review'] },
  { name: 'Next.js', ring: 'tech', use: 'Fast, typed front ends for internal tools and the sites I ship.', where: ['This portfolio', 'DJ Mahal'] },
  { name: 'FastAPI', ring: 'tech', use: 'Small Python services that put a model or a script behind a clean API.', where: ['NLP app', 'Internal tools'] },
  { name: 'Webhooks & APIs', short: 'Webhooks', ring: 'tech', use: 'Event triggers that start a workflow the moment an application lands.', where: ['ATS scoring', 'Sourcing'] },
  { name: 'LinkedIn Recruiter', ring: 'talent', use: 'Projects, InMails and pipelines for passive candidates.', where: ['NCG', 'Sourcing'] },
  { name: 'Boolean & X-Ray', ring: 'talent', use: 'Precise search strings, now generated and tuned by my sourcing tool.', where: ['Sourcing tool', 'NCG'] },
  { name: 'ATS Systems', ring: 'talent', use: 'Where every candidate and status lives, and where my automations write back.', where: ['ATS scoring', 'Pipelines'] },
  { name: 'MS Excel', ring: 'talent', use: 'Trackers, pivots and funnel numbers before they become dashboards.', where: ['PES placements', 'Reporting'] },
  { name: 'Google Workspace', short: 'Workspace', ring: 'talent', use: 'Sheets, Forms and Calendar as lightweight back ends for hiring workflows.', where: ['Coordination', 'Campus drives'] },
  { name: 'JD Writing', ring: 'talent', use: 'Clear, honest job descriptions that the scoring engine can read too.', where: ['NCG', 'ATS scoring'] },
  { name: 'Interview Coordination', short: 'Interviews', ring: 'talent', use: 'Scheduling across panels and time zones without the email ping-pong.', where: ['4Good.AI', 'PES'] },
  { name: 'Canva', ring: 'talent', use: 'Employer-brand posts and campus collateral, made quickly.', where: ['Content system', 'Campus'] },
]

const TOUR_MS = 2800

export default function ToolOrbit() {
  const [active, setActive] = useState(1)
  const [touring, setTouring] = useState(true)
  const [inView, setInView] = useState(false)
  const [hover, setHover] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const still = useReducedMotionSafe()

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Auto-tour through the tools until the visitor picks one.
  useEffect(() => {
    if (!touring || !inView || hover || still) return
    const t = window.setInterval(() => setActive(a => (a + 1) % TOOLS.length), TOUR_MS)
    return () => window.clearInterval(t)
  }, [touring, inView, hover, still])

  const pick = (i: number) => {
    setTouring(false)
    setActive(i)
  }

  const tool = TOOLS[active]
  const rings: Ring[] = ['tech', 'talent']

  return (
    <div
      ref={rootRef}
      className={`orbit-wrap${touring ? ' is-touring' : ''}`}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <div className="orbit" aria-hidden="true">
        <span className="orbit-grid" />
        {rings.map(ring => {
          const list = TOOLS.map((t, i) => ({ t, i })).filter(x => x.t.ring === ring)
          return (
            <div key={ring} className={`orb-ring is-${ring}${tool.ring === ring ? ' has-active' : ''}`}>
              <span className="orb-track" />
              {list.map(({ t, i }, k) => {
                const a = (360 / list.length) * k + (ring === 'talent' ? 22.5 : 0)
                return (
                  <span key={t.name} className="orb-slot" style={{ ['--a' as string]: `${a}deg` }}>
                    {i === active && <i className="orb-beam" />}
                    <span
                      className={`orb-node${i === active ? ' is-active' : ''}`}
                      onPointerEnter={() => pick(i)}
                      onClick={() => pick(i)}
                    >
                      <b />
                      {t.short ?? t.name}
                    </span>
                  </span>
                )
              })}
            </div>
          )
        })}
        <div className="orb-core">
          <span className="orb-pulse" />
          <span className="orb-pulse" />
          <strong className="font-fraunces">DK</strong>
          <span className="font-mono">{TOOLS.length} tools</span>
        </div>
      </div>

      <div className="orbit-panel">
        <div className="orbit-panel-head font-mono">
          <span>
            <i className={`orbit-key is-${tool.ring}`} />
            {tool.ring === 'tech' ? 'Automation & AI' : 'Talent & HR'}
          </span>
          <span>
            {String(active + 1).padStart(2, '0')} / {TOOLS.length}
          </span>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tool.name}
            className="orbit-detail"
            initial={{ opacity: 0, y: 10, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <h4 className="font-fraunces">{tool.name}</h4>
            <p>{tool.use}</p>
            <div className="orbit-where">
              <span className="font-mono">used in</span>
              {tool.where.map(w => (
                <em key={w}>{w}</em>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="orbit-progress" aria-hidden="true">
          {touring && !hover && inView && !still && <i key={active} style={{ animationDuration: `${TOUR_MS}ms` }} />}
        </div>

        <div className="orbit-chips" role="group" aria-label="Tools and platforms">
          {TOOLS.map((t, i) => (
            <button
              key={t.name}
              type="button"
              className={`orbit-chip is-${t.ring}${i === active ? ' is-active' : ''}`}
              aria-pressed={i === active}
              onClick={() => pick(i)}
              onFocus={() => pick(i)}
            >
              {t.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
