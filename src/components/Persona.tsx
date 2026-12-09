'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { smoothScrollTo } from './ui/smooth-scroll'
import WordReveal from './ui/word-reveal'
import SectionLabel from './ui/section-label'
import AgentSection from './ui/agent-section'

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]

const BELIEFS = [
  {
    icon: '🤖',
    title: 'Automation is empathy at scale',
    desc: 'Every workflow I automate at NCG frees up time for the human work that actually matters: the conversation, the judgement call, the welcome on day one.',
  },
  {
    icon: '📖',
    title: 'Every hire is a story',
    desc: "Recruitment isn't filling seats. It's matching the right chapter of someone's career to the right company's journey.",
  },
  {
    icon: '🔧',
    title: 'Tech literacy is an HR superpower',
    desc: 'Understanding what engineers actually build makes me a far better recruiter than someone reading buzzwords off a JD.',
  },
  {
    icon: '⚖️',
    title: 'Process + empathy = great hiring',
    desc: 'Structure without care is cold. Care without structure is chaos. The best hiring has both in equal measure.',
  },
  {
    icon: '❤️',
    title: "Why HR? I don't fully know, and that's the point",
    desc: 'I never chose HR to tick a box. Connecting people to opportunity, seeing someone land a role that changes their life: that just moves me. No logic. Pure pull.',
  },
]

const LEARNING = [
  { name: 'AI Agents & Automation', stage: 'building' },
  { name: 'Workflow Tools (n8n / Zapier)', stage: 'building' },
  { name: 'HR Analytics & Dashboards', stage: 'learning' },
  { name: 'ATS Optimisation', stage: 'building' },
  { name: 'Data-Driven Sourcing', stage: 'learning' },
  { name: 'Employer Branding Strategy', stage: 'learning' },
  { name: 'Behavioural Interviewing', stage: 'reading' },
  { name: 'LinkedIn Recruiter', stage: 'learning' },
]

const FUN_FACTS = [
  { emoji: '🐍', teaser: 'Code before copy', fact: 'Can debug a Python script before writing the job description for the role.' },
  { emoji: '🎙️', teaser: '5 or 500', fact: 'Comfortable presenting to a room of 5 or 500. Has done both at university events.' },
  { emoji: '🧠', teaser: 'Bias spotter', fact: 'Reads about behavioural economics and how cognitive biases show up in hiring decisions.' },
  {
    emoji: '🏴‍☠️',
    teaser: 'Infinite chances',
    fact: 'One Piece fan. Luffy: "As long as I live, there are infinite chances." That is how I treat a failed workflow run or a rejected application: just the next door.',
  },
  {
    emoji: '⚡',
    teaser: 'Never giving up',
    fact: 'Black Clover fan. Asta: "My magic is never giving up!" No shortcuts, just effort. Applies to a stubborn automation at midnight, and to sourcing passive candidates too.',
  },
]

/* ── Beliefs: a stack of cards; scrolling turns the top card away. ── */
const TINTS = ['#1f3b2c', '#2a2440', '#1d3346', '#3a2a1c', '#3d1f2a']

function BeliefCard({ b, i, n, pos }: { b: (typeof BELIEFS)[number]; i: number; n: number; pos: MotionValue<number> }) {
  const y = useTransform(pos, v => {
    const d = i - v
    return d < 0 ? `${Math.max(-1, d) * 125}%` : `${Math.min(d, 3) * 18}px`
  })
  const rotate = useTransform(pos, v => {
    const d = i - v
    return d < 0 ? Math.max(-1, d) * 14 : Math.min(d, 3) * (i % 2 ? 1.5 : -1.5)
  })
  const scale = useTransform(pos, v => {
    const d = i - v
    return d < 0 ? 1 : 1 - Math.min(d, 3) * 0.055
  })
  const opacity = useTransform(pos, v => {
    const d = i - v
    if (d < 0) return 1 - Math.min(1, Math.max(0, -d - 0.45) / 0.45)
    return d > 2.6 ? Math.max(0, 1 - (d - 2.6) / 0.4) : 1
  })
  // Cards further back are darker (not see-through), so only the top card reads.
  const filter = useTransform(pos, v => `brightness(${1 - Math.max(0, Math.min(i - v, 3)) * 0.22})`)
  return (
    <motion.article
      className="bs-card"
      style={{ y, rotate, scale, opacity, filter, zIndex: n - i, ['--tint' as string]: TINTS[i % TINTS.length] }}
    >
      <span className="bs-num font-fraunces" aria-hidden="true">
        {String(i + 1).padStart(2, '0')}
      </span>
      <span className="bs-icon" aria-hidden="true">{b.icon}</span>
      <h3 className="font-fraunces">{b.title}</h3>
      <p>{b.desc}</p>
    </motion.article>
  )
}

function BeliefStack() {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const n = BELIEFS.length
  const { scrollY } = useScroll()
  const pos = useMotionValue(0)
  const [cur, setCur] = useState(0)

  useEffect(() => {
    const measure = () => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const span = Math.max(1, r.height - window.innerHeight)
      const p = Math.max(0, Math.min(1, -r.top / span))
      // Hold each card for a beat: ease the position toward whole numbers.
      const raw = p * (n - 1)
      const k = Math.floor(raw)
      const f = raw - k
      const eased = f < 0.25 ? 0 : f > 0.85 ? 1 : (f - 0.25) / 0.6
      pos.set(Math.min(n - 1, k + eased))
    }
    measure()
    const unsub = scrollY.on('change', measure)
    window.addEventListener('resize', measure)
    return () => {
      unsub()
      window.removeEventListener('resize', measure)
    }
  }, [scrollY, pos, n])

  useMotionValueEvent(pos, 'change', v => setCur(Math.min(n - 1, Math.round(v))))

  const goTo = (k: number) => {
    const el = ref.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const span = el.offsetHeight - window.innerHeight
    smoothScrollTo(top + (Math.max(0, Math.min(n - 1, k)) / (n - 1)) * span)
  }

  if (reduced) {
    return (
      <ul className="bs-plain">
        {BELIEFS.map((b, i) => (
          <li key={b.title} className="spot">
            <span className="bs-plain-n font-mono">{String(i + 1).padStart(2, '0')}</span>
            <h3 className="font-fraunces">{b.title}</h3>
            <p>{b.desc}</p>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div ref={ref} className="bs" style={{ height: `calc(100vh + ${n - 1} * 28vh)` }}>
      <div className="bs-pin">
        <div className="bs-head font-mono" style={{ position: 'relative', zIndex: 20 }}>
          <span>
            what_i_believe <b>{String(cur + 1).padStart(2, '0')}</b> / {String(n).padStart(2, '0')}
          </span>
          <span className="bs-ctrl">
            <button type="button" onClick={() => goTo(cur - 1)} disabled={cur === 0} aria-label="Previous belief" data-magnetic>
              ↑
            </button>
            <button type="button" onClick={() => goTo(cur + 1)} disabled={cur === n - 1} aria-label="Next belief" data-magnetic>
              ↓
            </button>
          </span>
        </div>
        <div className="bs-stack" aria-live="polite">
          {BELIEFS.map((b, i) => (
            <BeliefCard key={b.title} b={b} i={i} n={n} pos={pos} />
          ))}
        </div>
        <span className="bs-hint font-mono" aria-hidden="true">
          {cur < n - 1 ? 'keep scrolling to turn the card' : 'that’s all five'}
        </span>
      </div>
    </div>
  )
}

/* ── Learning queue as a small task board ── */
const COLUMNS = [
  { key: 'reading', title: 'Reading', note: 'taking notes' },
  { key: 'learning', title: 'Learning', note: 'practising' },
  { key: 'building', title: 'Building', note: 'shipping it' },
] as const

function Board() {
  return (
    <div className="kb" data-agent="div.board">
      {COLUMNS.map((c, ci) => {
        const items = LEARNING.filter(l => l.stage === c.key)
        return (
          <section key={c.key} className={`kb-col is-${c.key}`} aria-label={`${c.title}: ${items.length}`}>
            <header className="kb-head">
              <span className="kb-dot" aria-hidden="true" />
              <b>{c.title}</b>
              <span className="kb-count font-mono">{items.length}</span>
              <span className="kb-note font-mono">{c.note}</span>
            </header>
            <ul>
              {items.map((l, i) => (
                <motion.li
                  key={l.name}
                  className="kb-card"
                  initial={{ opacity: 0, y: -24, rotate: i % 2 ? 3 : -3 }}
                  whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ type: 'spring', stiffness: 260, damping: 20, delay: ci * 0.18 + i * 0.09 }}
                  whileHover={{ y: -3 }}
                >
                  <span className="kb-name">{l.name}</span>
                  <span className="kb-bar" aria-hidden="true" style={{ ['--d' as string]: `${(ci * 3 + i) * 0.3}s` }} />
                </motion.li>
              ))}
            </ul>
            {ci < COLUMNS.length - 1 && (
              <span className="kb-arrow" aria-hidden="true">
                →
              </span>
            )}
          </section>
        )
      })}
    </div>
  )
}

/* ── Fun facts as a fanned deck: pick a card and it lifts out and turns over. ── */
const DECK_TINTS = ['#163a2b', '#2f2346', '#3b2a17', '#3a1c22', '#18324a']

function FanDeck() {
  const [open, setOpen] = useState<number | null>(null)
  const [hover, setHover] = useState(false)
  const [compact, setCompact] = useState(false)
  const n = FUN_FACTS.length

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)')
    const sync = () => setCompact(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  const mid = (n - 1) / 2

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') setOpen(o => (o === null ? 0 : (o + 1) % n))
      if (e.key === 'ArrowLeft') setOpen(o => (o === null ? 0 : (o - 1 + n) % n))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, n])

  return (
    <div className="fd-wrap" data-agent="div.deck">
      <div className={`fd${hover ? ' is-spread' : ''}`} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
        {FUN_FACTS.map((f, i) => {
          const o = i - mid
          const isOpen = open === i
          const spread = (hover || open !== null ? 1.45 : 1) * (compact ? 0.5 : 1)
          const push = (open === null || isOpen ? 0 : i < open ? -1 : 1) * (compact ? 0.5 : 1)
          return (
            <motion.button
              key={f.teaser}
              type="button"
              className={`fd-card${isOpen ? ' is-open' : ''}`}
              aria-pressed={isOpen}
              aria-label={isOpen ? `${f.teaser}: ${f.fact}` : `Turn over: ${f.teaser}`}
              onClick={() => setOpen(isOpen ? null : i)}
              style={{ zIndex: isOpen ? 50 : 10 + i, ['--tint' as string]: DECK_TINTS[i % DECK_TINTS.length] }}
              initial={false}
              animate={
                isOpen
                  ? { rotate: 0, x: 0, y: -46, scale: 1.08, filter: 'brightness(1)' }
                  : {
                      rotate: o * 8 * spread + push * 10,
                      x: o * 30 * spread + push * 70,
                      y: Math.abs(o) * 8 + (open === null ? 0 : 10),
                      scale: open === null ? 1 : 0.92,
                      filter: open === null ? 'brightness(1)' : 'brightness(0.42)',
                    }
              }
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            >
              <motion.span className="fd-inner" animate={{ rotateY: isOpen ? 180 : 0 }} transition={{ duration: 0.6, ease }}>
                <span className="fd-face fd-front">
                  <span className="fd-idx font-mono">
                    {String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
                  </span>
                  <span className="fd-emoji" aria-hidden="true">{f.emoji}</span>
                  <span className="fd-teaser font-fraunces">{f.teaser}</span>
                </span>
                <span className="fd-face fd-back">
                  <span className="fd-teaser-s font-mono">{f.teaser}</span>
                  <span className="fd-fact">{f.fact}</span>
                  <span className="fd-close font-mono">tap to put back</span>
                </span>
              </motion.span>
            </motion.button>
          )
        })}
      </div>
      <div className="fd-nav font-mono">
        <button type="button" onClick={() => setOpen(o => (o === null ? n - 1 : (o - 1 + n) % n))} aria-label="Previous fact" data-magnetic>
          ←
        </button>
        <span>{open === null ? 'pick a card' : `${String(open + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`}</span>
        <button type="button" onClick={() => setOpen(o => (o === null ? 0 : (o + 1) % n))} aria-label="Next fact" data-magnetic>
          →
        </button>
      </div>
    </div>
  )
}

export default function Persona() {
  return (
    <AgentSection id="persona">
      <SectionLabel>The Person</SectionLabel>
      <h2 className="font-fraunces section-title" data-agent="h2.title">
        <WordReveal text={'Beyond the resume.'} />
      </h2>

      <BeliefStack />

      {/* ── Learning queue ── */}
      <p className="ps-k font-mono" data-agent="p.label-learning" style={{ marginTop: 56 }}>
        learning_queue · reading → learning → building
      </p>
      <Board />

      {/* ── Fun facts ── */}
      <p className="ps-k font-mono" data-agent="p.label-facts" style={{ marginTop: 72 }}>
        fun_facts · pick a card
      </p>
      <FanDeck />
    </AgentSection>
  )
}
