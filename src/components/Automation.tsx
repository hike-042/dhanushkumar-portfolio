'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import SectionLabel from './ui/section-label'
import WordReveal from './ui/word-reveal'
import useDeviceProfile from './ui/use-device-profile'
import { useMotionPaused } from './ui/motion-pause'

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]

type Kind = 'trigger' | 'ai' | 'logic' | 'human' | 'action'

interface Step {
  kind: Kind
  label: string
  log: string
}

interface Flow {
  id: string
  name: string
  blurb: string
  steps: Step[]
}

/* Illustrative flows: the kind of people-process automation I design. */
const FLOWS: Flow[] = [
  {
    id: 'screening',
    name: 'Candidate screening',
    blurb: 'Applications get read, matched against the JD and summarised, so the recruiter spends their time on the conversation, not the inbox.',
    steps: [
      { kind: 'trigger', label: 'New application', log: 'webhook: application.received' },
      { kind: 'ai', label: 'Parse résumé', log: 'llm.extract(skills, experience, notice)' },
      { kind: 'logic', label: 'Match to JD', log: 'score = match(profile, jd.must_haves)' },
      { kind: 'human', label: 'Recruiter review', log: 'await recruiter.approve(shortlist)' },
      { kind: 'action', label: 'Update ATS + reply', log: 'ats.update(); mail.send(next_steps)' },
    ],
  },
  {
    id: 'scheduling',
    name: 'Interview scheduling',
    blurb: 'No more five-email threads to find a slot: availability is checked, options are proposed, and reminders go out automatically.',
    steps: [
      { kind: 'trigger', label: 'Shortlisted', log: 'event: candidate.shortlisted' },
      { kind: 'logic', label: 'Check calendars', log: 'calendar.freebusy(panel, 5d)' },
      { kind: 'ai', label: 'Draft invite', log: 'llm.write(invite, tone="warm")' },
      { kind: 'human', label: 'Candidate picks slot', log: 'await candidate.confirm(slot)' },
      { kind: 'action', label: 'Invite + reminders', log: 'calendar.create(); remind(-24h, -1h)' },
    ],
  },
  {
    id: 'onboarding',
    name: 'New-joiner onboarding',
    blurb: 'Day one should feel like a welcome, not paperwork. Accounts, checklists and intros run in the background.',
    steps: [
      { kind: 'trigger', label: 'Offer accepted', log: 'event: offer.accepted' },
      { kind: 'action', label: 'Create accounts', log: 'workspace.provision(email, tools)' },
      { kind: 'logic', label: 'Docs checklist', log: 'track(documents, due="day-1")' },
      { kind: 'human', label: 'Buddy intro', log: 'await buddy.assign(team)' },
      { kind: 'ai', label: 'Day-1 welcome pack', log: 'llm.compose(welcome, role, team)' },
    ],
  },
]

const KIND_META: Record<Kind, { tag: string; icon: string }> = {
  trigger: { tag: 'Trigger', icon: '◉' },
  ai: { tag: 'AI', icon: '✦' },
  logic: { tag: 'Logic', icon: '⌥' },
  human: { tag: 'Human', icon: '☺' },
  action: { tag: 'Action', icon: '➜' },
}

const PRINCIPLES = [
  {
    title: 'Human in the loop',
    desc: 'AI drafts, sorts and reminds. People decide. Every flow keeps a clear checkpoint where a person signs off.',
  },
  {
    title: 'Start from the pain',
    desc: 'I sit with the people doing the work first. The best automation removes the task they hate, not the one that demos well.',
  },
  {
    title: 'Readable, not magic',
    desc: 'Documented steps, simple logs and plain-English handovers, so the team can trust it and fix it without me.',
  },
]

// Pin the canvas only where it fits on screen beside the page header.
const PIN_QUERY = '(min-width: 900px) and (min-height: 640px)'
function subscribePin(cb: () => void) {
  const mq = window.matchMedia(PIN_QUERY)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}
const getPin = () => window.matchMedia(PIN_QUERY).matches
const getPinServer = () => false
const PIN_TOP = 88

const STACK = ['Python', 'n8n', 'Zapier', 'LLM APIs', 'AI Agents', 'Google Workspace', 'Excel / Sheets', 'Webhooks & APIs']

export default function Automation() {
  const { prefersReducedMotion: osReduced } = useDeviceProfile()
  const paused = useMotionPaused()
  const prefersReducedMotion = osReduced || paused
  const [flowIdx, setFlowIdx] = useState(0)
  const [active, setActive] = useState(0)
  const flow = FLOWS[flowIdx]
  const total = flow.steps.length
  const pin = useSyncExternalStore(subscribePin, getPin, getPinServer) && !prefersReducedMotion
  const scrollyRef = useRef<HTMLDivElement>(null)
  const stickyRef = useRef<HTMLDivElement>(null)

  // Scroll runs the workflow. Wide screens: the canvas pins and each stretch of
  // scrolling advances one step. Phones: the run follows the canvas up the screen.
  useEffect(() => {
    if (prefersReducedMotion) return
    const wrap = scrollyRef.current
    const sticky = stickyRef.current
    if (!wrap || !sticky) return
    let frame = 0
    const update = () => {
      frame = 0
      const r = wrap.getBoundingClientRect()
      const vh = window.innerHeight
      let p: number
      if (pin) {
        const dist = r.height - sticky.offsetHeight
        p = dist > 0 ? (PIN_TOP - r.top) / dist : 1
      } else {
        p = (vh * 0.8 - r.top) / (r.height + vh * 0.2)
      }
      p = Math.min(1, Math.max(0, p))
      wrap.style.setProperty('--p', p.toFixed(4))
      const next = Math.min(total, Math.floor(p * (total + 1)))
      setActive(prev => (prev === next ? prev : next))
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    frame = requestAnimationFrame(update)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [pin, total, prefersReducedMotion])

  // Reduced motion: show the finished run, no stepping.
  const step = prefersReducedMotion ? total : active
  const shown = Math.min(step, total - 1)
  const done = step >= total

  function selectFlow(i: number) {
    setFlowIdx(i)
  }

  return (
    <section id="automation" className="site-section">
      <SectionLabel>How I Build</SectionLabel>

      <h2
        className="font-fraunces"
        style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)', fontWeight: 400, lineHeight: 1.1, letterSpacing: '-.02em', marginBottom: 16 }}
      >
        <WordReveal text={'Automations with\na human in the loop.'} delay={0.07} />
      </h2>
      <p style={{ fontSize: '1rem', fontWeight: 300, color: 'var(--text-2)', lineHeight: 1.8, maxWidth: 620, marginBottom: 36 }}>
        I&apos;ve done the recruiting and coordination work by hand, so I know where the hours go. These example flows show the kind of
        people-process automation I design: AI handles the repetitive parts, and people keep the judgement calls.
      </p>

      <div
        ref={scrollyRef}
        className={`flow-scrolly${pin ? ' is-pinned' : ''}`}
      >
      <div ref={stickyRef} className="flow-sticky">
      {/* ── Flow tabs ── */}
      <div className="flow-tabs" role="tablist" aria-label="Example automation flows">
        {FLOWS.map((f, i) => (
          <button
            key={f.id}
            role="tab"
            aria-selected={i === flowIdx}
            className={`flow-tab${i === flowIdx ? ' is-active' : ''}`}
            onClick={() => selectFlow(i)}
          >
            {i === flowIdx && (
              <motion.span layoutId="flow-tab-pill" className="flow-tab-pill" transition={{ duration: 0.35, ease }} />
            )}
            <span style={{ position: 'relative' }}>{f.name}</span>
          </button>
        ))}
      </div>

      {/* ── Canvas ── */}
      <div className="flow-canvas">
        <div className="flow-canvas-head font-mono">
          <span className="flow-dots" aria-hidden="true"><i /><i /><i /></span>
          <span>workflows / {flow.id}.flow</span>
          {!prefersReducedMotion && !done && (
            <span className="flow-hint">
              {pin ? 'scroll to run' : 'runs as you scroll'} <span className="flow-hint-arrow" aria-hidden="true">↓</span>
            </span>
          )}
          <span className={`flow-run${done ? ' is-done' : ''}`}>{done ? '✓ completed' : '● running'}</span>
          {!prefersReducedMotion && <span className="flow-progress" aria-hidden="true" />}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={flow.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease }}
          >
            <p style={{ fontSize: '.9rem', color: 'var(--text-2)', fontWeight: 300, lineHeight: 1.7, maxWidth: 640, margin: '0 0 28px' }}>
              {flow.blurb}
            </p>

            <ol className="flow-track">
              {flow.steps.map((st, i) => {
                const state = done || i < shown ? 'done' : i === shown ? 'active' : 'idle'
                return (
                  <li key={st.label} className={`flow-node kind-${st.kind} is-${state}`}>
                    <div className="flow-node-card">
                      <span className="flow-node-tag font-mono">
                        <span aria-hidden="true">{KIND_META[st.kind].icon}</span> {KIND_META[st.kind].tag}
                      </span>
                      <span className="flow-node-label">{st.label}</span>
                    </div>
                    {i < total - 1 && (
                      <span className={`flow-wire${i < shown || done ? ' is-lit' : ''}`} aria-hidden="true">
                        <span className="flow-packet" />
                      </span>
                    )}
                  </li>
                )
              })}
            </ol>

            <div className="flow-log font-mono" aria-live="polite">
              {flow.steps.slice(0, shown + 1).map((st, i) => (
                <motion.div key={st.log} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
                  <span style={{ color: 'var(--text-3)' }}>{String(i + 1).padStart(2, '0')}</span>{' '}
                  <span className={st.kind === 'human' ? 'log-human' : undefined}>{st.log}</span>
                </motion.div>
              ))}
              {done && <div className="log-done">✓ done · handed back to a human, with the busywork already finished</div>}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      </div>
      {/* scroll room for the pinned run: sticky only travels inside its parent's content box */}
      {pin && <div aria-hidden="true" style={{ height: `${(total + 1) * 26}vh` }} />}
      </div>

      {/* ── Principles ── */}
      <div className="principle-grid">
        {PRINCIPLES.map((p, i) => (
          <motion.div
            key={p.title}
            className="principle-card"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.5, delay: i * 0.08, ease }}
          >
            <h3 style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text)', margin: '0 0 8px' }}>{p.title}</h3>
            <p style={{ fontSize: '.86rem', fontWeight: 300, color: 'var(--text-2)', lineHeight: 1.65, margin: 0 }}>{p.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* ── Stack ── */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 28 }}>
        <span className="font-mono" style={{ fontSize: '.72rem', color: 'var(--text-3)', marginRight: 6 }}>toolbelt:</span>
        {STACK.map(t => (
          <span key={t} className="stack-chip">{t}</span>
        ))}
      </div>
    </section>
  )
}
