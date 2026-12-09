'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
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

function FlipCard({ f, i }: { f: (typeof FUN_FACTS)[number]; i: number }) {
  const [flipped, setFlipped] = useState(false)
  return (
    <button
      type="button"
      className={`ff-card${flipped ? ' is-flipped' : ''}${i > 2 ? ' is-wide' : ''}`}
      onClick={() => setFlipped(v => !v)}
      aria-pressed={flipped}
      data-agent={`button.fact-${i + 1}`}
    >
      <span className="ff-inner">
        <span className="ff-face ff-front">
          <span className="ff-emoji" aria-hidden="true">{f.emoji}</span>
          <span className="ff-teaser font-fraunces">{f.teaser}</span>
          <span className="ff-hint font-mono">tap to flip ↻</span>
        </span>
        <span className="ff-face ff-back">
          <span className="ff-fact">{f.fact}</span>
        </span>
      </span>
    </button>
  )
}

export default function Persona() {
  const [active, setActive] = useState(0)
  const b = BELIEFS[active]

  return (
    <AgentSection id="persona">
      <SectionLabel>The Person</SectionLabel>
      <h2 className="font-fraunces section-title" data-agent="h2.title">
        <WordReveal text={'Beyond the resume.'} />
      </h2>

      {/* ── Beliefs: manifesto ── */}
      <p className="ps-k font-mono" data-agent="p.label">
        what_i_believe ({BELIEFS.length})
      </p>
      <div className="mf" data-agent="div.manifesto">
        <ol className="mf-list" role="tablist" aria-label="What I believe">
          {BELIEFS.map((x, i) => (
            <li key={x.title}>
              <button
                type="button"
                role="tab"
                aria-selected={i === active}
                className={`mf-item${i === active ? ' is-active' : ''}`}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
              >
                <span className="mf-num font-mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="mf-title">{x.title}</span>
                {i === active && <motion.span layoutId="mf-bar" className="mf-bar" transition={{ duration: 0.35, ease }} />}
              </button>
            </li>
          ))}
        </ol>

        <div className="mf-stage spot" role="tabpanel">
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(6px)' }}
              transition={{ duration: 0.35, ease }}
            >
              <span className="mf-icon" aria-hidden="true">{b.icon}</span>
              <h3 className="font-fraunces">{b.title}</h3>
              <p>{b.desc}</p>
            </motion.div>
          </AnimatePresence>
          <span className="mf-count font-mono" aria-hidden="true">
            {String(active + 1).padStart(2, '0')} / {String(BELIEFS.length).padStart(2, '0')}
          </span>
        </div>

        {/* phones: every belief, open */}
        <ul className="mf-mobile">
          {BELIEFS.map(x => (
            <li key={x.title} className="spot">
              <span aria-hidden="true">{x.icon}</span>
              <h3>{x.title}</h3>
              <p>{x.desc}</p>
            </li>
          ))}
        </ul>
      </div>

      {/* ── Learning queue ── */}
      <p className="ps-k font-mono" data-agent="p.label-learning" style={{ marginTop: 64 }}>
        learning_queue · in progress
      </p>
      <ul className="lq" data-agent="ul.learning">
        {LEARNING.map((l, i) => (
          <li key={l.name} className="lq-item" style={{ ['--d' as string]: `${i * 0.35}s` }}>
            <span className={`lq-stage font-mono is-${l.stage}`}>{l.stage}</span>
            <span className="lq-name">{l.name}</span>
            <span className="lq-bar" aria-hidden="true" />
          </li>
        ))}
      </ul>

      {/* ── Fun facts: flip cards ── */}
      <p className="ps-k font-mono" data-agent="p.label-facts" style={{ marginTop: 64 }}>
        fun_facts · tap a card
      </p>
      <div className="ff-grid">
        {FUN_FACTS.map((f, i) => (
          <FlipCard key={f.teaser} f={f} i={i} />
        ))}
      </div>
    </AgentSection>
  )
}
