'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import SectionLabel from './ui/section-label'
import WordReveal from './ui/word-reveal'
import useDeviceProfile from './ui/use-device-profile'
import AgentSection from './ui/agent-section'
import GithubPanel from './ui/github-panel'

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
  before: string
  after: string
  steps: Step[]
}

/* The three kinds of tools I build for TA teams at NCG, shown as simplified flows. */
const FLOWS: Flow[] = [
  {
    id: 'ats-scoring',
    name: 'ATS scoring engine',
    blurb: 'Every résumé is parsed and scored against the JD’s must-haves, so recruiters start from a ranked shortlist instead of a pile.',
    before: 'Recruiters read every résumé top to bottom to find the few that fit.',
    after: 'They start from a ranked list and spend their time on the best candidates.',
    steps: [
      { kind: 'trigger', label: 'Résumé received', log: 'webhook: application.received' },
      { kind: 'ai', label: 'Parse + extract', log: 'llm.extract(skills, years, notice, location)' },
      { kind: 'logic', label: 'Score vs JD', log: 'score = weigh(profile, jd.must_haves, jd.nice_to_haves)' },
      { kind: 'human', label: 'Recruiter review', log: 'await recruiter.review(ranked_shortlist)' },
      { kind: 'action', label: 'Update ATS + reply', log: 'ats.update(stage); mail.send(next_steps)' },
    ],
  },
  {
    id: 'sourcing',
    name: 'Boolean / X-Ray sourcing',
    blurb: 'Paste a JD and get ready-to-run Boolean and X-Ray search strings, so sourcing starts in minutes, not an afternoon.',
    before: 'Each recruiter hand-wrote search strings, and the good ones lived in personal notes.',
    after: 'Strong strings are generated in seconds and saved for the whole team to reuse.',
    steps: [
      { kind: 'trigger', label: 'JD pasted', log: 'input: jd.text' },
      { kind: 'ai', label: 'Pull titles + skills', log: 'llm.extract(titles, skills, synonyms, locations)' },
      { kind: 'logic', label: 'Build search strings', log: 'boolean(); xray("site:linkedin.com/in")' },
      { kind: 'human', label: 'Recruiter tunes it', log: 'await recruiter.tweak(strings)' },
      { kind: 'action', label: 'Save to library', log: 'library.save(role, strings)' },
    ],
  },
  {
    id: 'linkedin-content',
    name: 'LinkedIn content system',
    blurb: 'A weekly brief turns into on-brand hiring posts, checked and queued, so the employer brand stays active without the scramble.',
    before: 'Hiring posts went out when someone found the time, in five different voices.',
    after: 'A steady, on-brand weekly rhythm, with a person approving every post.',
    steps: [
      { kind: 'trigger', label: 'Weekly brief', log: 'cron: monday 09:00 · brief.load()' },
      { kind: 'ai', label: 'Draft posts', log: 'llm.write(posts, voice="brand", roles)' },
      { kind: 'logic', label: 'Check hooks + length', log: 'lint(hook, length, hashtags<=3)' },
      { kind: 'human', label: 'TA lead approves', log: 'await lead.approve(drafts)' },
      { kind: 'action', label: 'Schedule + track', log: 'queue.schedule(); track(reach, comments)' },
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
const PIN_QUERY = '(min-width: 900px) and (min-height: 760px) and (orientation: landscape)'
function subscribePin(cb: () => void) {
  const mq = window.matchMedia(PIN_QUERY)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}
const getPin = () => window.matchMedia(PIN_QUERY).matches
const getPinServer = () => false
const PIN_TOP = 88

const STACK = ['Python', 'FastAPI', 'n8n', 'LLM APIs', 'AI Agents', 'Next.js', 'Google Workspace', 'Webhooks & APIs']

export default function Automation() {
  const { prefersReducedMotion: osReduced } = useDeviceProfile()
  const prefersReducedMotion = osReduced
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
    <AgentSection id="automation" word="Build">
      <SectionLabel>How I Build</SectionLabel>

      <h2 className="font-fraunces section-title" data-agent="h2.title">
        <WordReveal text={'Automations with\na human in the loop.'} />
      </h2>
      <p className="section-sub" data-agent="p.sub">
        I&apos;ve done the recruiting and coordination work by hand, so I know where the hours go. At NCG I build the tools TA teams
        use every day. Here is how three of them work, simplified: <mark className="hl">AI does the repetitive parts, and people keep the judgement calls.</mark>
      </p>

      <div
        ref={scrollyRef}
        className={`flow-scrolly${pin ? ' is-pinned' : ''}`}
      >
      <div ref={stickyRef} className="flow-sticky">
      {/* ── Flow tabs ── */}
      <div className="flow-tabs" role="tablist" aria-label="Automation tools" data-agent="nav.tabs">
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
      <div className="flow-canvas" data-agent="div.canvas">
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

            <div className={`flow-shift${done ? ' is-done' : ''}`}>
              <div className="flow-shift-col">
                <span className="flow-shift-k font-mono">before</span>
                <p>{flow.before}</p>
              </div>
              <span className="flow-shift-arrow" aria-hidden="true">→</span>
              <div className="flow-shift-col is-after">
                <span className="flow-shift-k font-mono">after</span>
                <p>{flow.after}</p>
              </div>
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
            className="principle-card spot"
            data-agent={`div.principle-${i + 1}`}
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
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 28 }} data-agent="div.toolbelt">
        <span className="font-mono" style={{ fontSize: '.72rem', color: 'var(--text-3)', marginRight: 6 }}>toolbelt:</span>
        {STACK.map(t => (
          <span key={t} className="stack-chip">{t}</span>
        ))}
      </div>

      <GithubPanel />
    </AgentSection>
  )
}
