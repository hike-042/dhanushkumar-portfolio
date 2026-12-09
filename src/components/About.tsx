'use client'

import { motion } from 'framer-motion'
import AgentSection from './ui/agent-section'
import WordReveal from './ui/word-reveal'
import SectionLabel from './ui/section-label'

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]

const PILLARS = [
  { icon: '🤖', name: 'Automation Builder', desc: 'Designs AI-driven workflows and agents that cut out repetitive work.', tag: 'core' },
  { icon: '💻', name: 'Tech-Literate', desc: 'Reads specs, stacks and APIs, and knows what engineering teams actually need.' },
  { icon: '🤝', name: 'Relationship Builder', desc: 'Builds genuine trust with candidates, hiring managers and stakeholders.' },
  { icon: '⚙️', name: 'Process-Driven', desc: 'Brings structure: SOPs, tracking and quality management thinking.' },
  { icon: '🎤', name: 'Communicator', desc: 'Public speaker, confident in rooms from campus to boardroom.' },
]

const SKILLS = [
  {
    group: 'Automation & AI',
    code: 'AI',
    items: [
      { name: 'AI Tool Integration', level: 88 },
      { name: 'Workflow Automation', level: 85 },
      { name: 'Python Scripting', level: 80 },
      { name: 'Process Automation (RPA)', level: 78 },
    ],
  },
  {
    group: 'Talent & HR',
    code: 'HR',
    items: [
      { name: 'JD Analysis', level: 92 },
      { name: 'Talent Acquisition', level: 88 },
      { name: 'Campus Recruitment', level: 82 },
      { name: 'Boolean Search', level: 78 },
    ],
  },
  {
    group: 'Operations',
    code: 'OPS',
    items: [
      { name: 'Stakeholder Management', level: 80 },
      { name: 'Quality Management (ISO)', level: 75 },
      { name: 'Process Design', level: 72 },
    ],
  },
  {
    group: 'Communication',
    code: 'COM',
    items: [
      { name: 'Public Speaking', level: 88 },
      { name: 'Corporate Relations', level: 85 },
      { name: 'Team Leadership', level: 80 },
    ],
  },
]

const EDUCATION = [
  {
    degree: 'BE, Computer Science & Engineering',
    short: 'BE CSE',
    school: 'Mepco Schlenk Engineering College',
    year: '2020 – 2024',
    highlights: ['DBMS', 'Software Engineering'],
    note: 'The engineering half: how systems, data and software fit together.',
  },
  {
    degree: 'MBA, Human Resources',
    short: 'MBA HR',
    school: 'PES University, Bengaluru',
    year: '2024 – 2026',
    highlights: ['Talent Acquisition', 'OB & HR Analytics', 'Summit Head'],
    note: 'The people half: how hiring, teams and organisations really work.',
  },
]

const TOOLS_A = ['Python', 'n8n', 'Zapier', 'LLM APIs', 'AI Agents', 'Next.js', 'FastAPI', 'Webhooks & APIs']
const TOOLS_B = ['LinkedIn Recruiter', 'Boolean & X-Ray', 'ATS Systems', 'MS Excel', 'Google Workspace', 'JD Writing', 'Interview Coordination', 'Canva']

const BRING = [
  'Automation-first mindset: scripts and AI agents over manual work',
  'Tech fluency: reads specs and JDs like an engineer',
  'Python and AI tool integration for real workflows',
  'Structured ops thinking and clear documentation',
  'Genuine care for people, not just process',
]
const LOOKING = [
  'Space to build and ship automation systems end to end',
  'Teams that value tech and people thinking together',
  'Room to keep learning AI agents and workflow tools',
  'Mentorship from experienced automation and AI engineers',
  'A culture that values impact over busywork',
]

const STYLE = [
  { label: 'Fast Learner', icon: '⚡', desc: 'Picks up a new tool by building something small with it the same week.' },
  { label: 'Detail-Oriented', icon: '🔍', desc: 'Checks the edge cases a recruiter or a candidate will actually hit.' },
  { label: 'Collaborative', icon: '🤝', desc: 'Builds with the people who will use the thing, not just for them.' },
  { label: 'Data-Informed', icon: '📊', desc: 'Starts from the numbers: time spent, drop-offs, response rates.' },
  { label: 'Empathetic', icon: '❤️', desc: 'Remembers that every row in a hiring sheet is a person waiting.' },
  { label: 'Async-Friendly', icon: '💬', desc: 'Writes things down so work keeps moving across time zones.' },
  { label: 'Structured Thinker', icon: '🧩', desc: 'Breaks messy processes into clear, automatable steps.' },
  { label: 'Ownership Mindset', icon: '🎯', desc: 'Ships it, documents it and stays around to fix it.' },
]

const linkStyle: React.CSSProperties = {
  color: 'var(--text)',
  fontWeight: 500,
  textDecoration: 'underline',
  textDecorationColor: 'rgba(var(--accent-rgb), .45)',
  textUnderlineOffset: '3px',
}

function Meter({ level, delay }: { level: number; delay: number }) {
  const lit = Math.round(level / 10)
  return (
    <span className="meter" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <motion.i
          key={i}
          className={i < lit ? 'on' : undefined}
          initial={{ opacity: 0.15, scaleY: 0.4 }}
          whileInView={{ opacity: i < lit ? 1 : 0.18, scaleY: 1 }}
          viewport={{ once: true, margin: '-30px' }}
          transition={{ duration: 0.3, delay: delay + i * 0.045, ease }}
        />
      ))}
    </span>
  )
}

export default function About() {
  return (
    <AgentSection id="about">
      <SectionLabel>About</SectionLabel>

      {/* ── Intro: heading + Venn ── */}
      <div className="about-intro">
        <div>
          <h2 className="font-fraunces section-title" data-agent="h2.title">
            <WordReveal text={'The automation engineer\nwho still speaks HR.'} />
          </h2>

          <p className="about-lede" data-agent="p.lede">
            Most automation engineers have never sat in a hiring conversation. Most HR professionals can&apos;t read a system
            design document. <strong>I sit in between</strong>, with a BE in Computer Science and an MBA in HR, and I build
            for both.
          </p>

          <ol className="about-path" data-agent="ol.path">
            <li>
              <span className="about-path-when font-mono">now</span>
              <span>
                <strong>AI Automation Engineer</strong> at{' '}
                <a href="https://netconnectglobal.com" target="_blank" rel="noopener noreferrer" style={linkStyle}>
                  Netconnect Global
                </a>
                , building the sourcing, content and screening tools TA teams use daily.
              </span>
            </li>
            <li>
              <span className="about-path-when font-mono">before</span>
              <span>
                Project Management Intern at{' '}
                <a href="https://4gd.ai" target="_blank" rel="noopener noreferrer" style={linkStyle}>
                  4Good.AI
                </a>
                .
              </span>
            </li>
            <li>
              <span className="about-path-when font-mono">earlier</span>
              <span>
                Corporate relations and placements at{' '}
                <a href="https://pes.edu" target="_blank" rel="noopener noreferrer" style={linkStyle}>
                  PES University
                </a>
                , managing recruiter relationships end to end.
              </span>
            </li>
          </ol>
        </div>

        <div className="venn" data-agent="svg.venn" aria-label="Engineering and People overlap: that overlap is where I work">
          <motion.div
            className="venn-c venn-tech"
            initial={{ x: '-22%' }}
            whileInView={{ x: '0%' }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 1.1, ease }}
          >
            <span className="venn-t">Engineering</span>
            <span className="venn-s font-mono">BE CSE · Python · AI agents</span>
          </motion.div>
          <motion.div
            className="venn-c venn-people"
            initial={{ x: '22%' }}
            whileInView={{ x: '0%' }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 1.1, ease }}
          >
            <span className="venn-t">People</span>
            <span className="venn-s font-mono">MBA HR · TA · Ops</span>
          </motion.div>
          <motion.div
            className="venn-me"
            initial={{ opacity: 0, scale: 0.6 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay: 0.9, ease }}
          >
            <span className="font-fraunces">me</span>
          </motion.div>
        </div>
      </div>

      {/* ── Strengths bento ── */}
      <div className="pillar-bento">
        {PILLARS.map((p, i) => (
          <div key={p.name} className={`pillar spot${i === 0 ? ' pillar-lead' : ''}`} data-agent={`div.${p.name.split(' ')[0].toLowerCase()}`}>
            <span className="pillar-icon" aria-hidden="true">{p.icon}</span>
            <h3>{p.name}</h3>
            <p>{p.desc}</p>
            {p.tag && <span className="pillar-tag font-mono">primary</span>}
          </div>
        ))}
      </div>

      {/* ── Core skills ── */}
      <SectionLabel style={{ marginTop: 72 }}>Core Skills</SectionLabel>
      <div className="skill-board">
        {SKILLS.map((s, gi) => (
          <div key={s.group} className="skill-card spot" data-agent={`div.skills-${s.code.toLowerCase()}`}>
            <div className="skill-card-head">
              <span className="skill-code font-mono">{s.code}</span>
              <h3>{s.group}</h3>
              <span className="skill-count font-mono">{s.items.length} skills</span>
            </div>
            <ul>
              {s.items.map((item, i) => (
                <li key={item.name}>
                  <span className="skill-name">{item.name}</span>
                  <Meter level={item.level} delay={gi * 0.05 + i * 0.08} />
                  <span className="skill-val font-mono">{item.level}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* ── Education rail ── */}
      <SectionLabel style={{ marginTop: 72 }}>Education</SectionLabel>
      <div className="edu-rail">
        <motion.span
          className="edu-line"
          aria-hidden="true"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 1.2, ease }}
        />
        {EDUCATION.map((e, i) => (
          <article key={e.degree} className="edu-stop" data-agent={`article.${e.short.toLowerCase().replace(' ', '-')}`}>
            <span className="edu-node" aria-hidden="true">
              <span>{i + 1}</span>
            </span>
            <div className="edu-card spot">
              <span className="edu-watermark font-fraunces" aria-hidden="true">{e.short.split(' ')[0]}</span>
              <div className="edu-top">
                <span className="edu-year font-mono">{e.year}</span>
                <span className="edu-badge">Completed</span>
              </div>
              <h3>{e.degree}</h3>
              <p className="edu-school">{e.school}</p>
              <p className="edu-note">{e.note}</p>
              <div className="edu-tags">
                {e.highlights.map(h => (
                  <span key={h}>{h}</span>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* ── Tools marquee ── */}
      <SectionLabel style={{ marginTop: 72 }}>Tools &amp; Platforms</SectionLabel>
      <div className="tool-rows" data-agent="div.toolbelt">
        <span className="sr-only">{[...TOOLS_A, ...TOOLS_B].join(', ')}</span>
        {[TOOLS_A, TOOLS_B].map((row, r) => (
          <div key={r} className={`tool-row${r ? ' is-reverse' : ''}`} aria-hidden="true">
            <div className="tool-track">
              {[...row, ...row].map((t, i) => (
                <span key={i} className={`tool-chip${r === 0 ? ' is-tech' : ''}`}>
                  {t}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* ── Fit report ── */}
      <SectionLabel style={{ marginTop: 72 }}>Fit at a Glance</SectionLabel>
      <div className="fit-report" data-agent="div.fit_report">
        <div className="fit-head font-mono">
          <span className="flow-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>fit_report · AI Automation × People</span>
          <span className="fit-status">● 5 / 5 matched</span>
        </div>
        <div className="fit-body">
          <div className="fit-score" aria-hidden="true">
            <svg viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="50" className="fit-ring-bg" />
              <motion.circle
                cx="60"
                cy="60"
                r="50"
                className="fit-ring"
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 1.4, ease }}
              />
            </svg>
            <span className="fit-score-v font-fraunces">5/5</span>
            <span className="fit-score-l font-mono">requirements met</span>
          </div>
          <div className="fit-col">
            <h3 className="font-mono">what_i_bring</h3>
            <ul>
              {BRING.map((b, i) => (
                <motion.li
                  key={b}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-30px' }}
                  transition={{ duration: 0.4, delay: 0.2 + i * 0.12, ease }}
                >
                  <span className="fit-check" aria-hidden="true">✓</span>
                  {b}
                </motion.li>
              ))}
            </ul>
          </div>
          <div className="fit-col is-looking">
            <h3 className="font-mono">looking_for</h3>
            <ul>
              {LOOKING.map((b, i) => (
                <motion.li
                  key={b}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-30px' }}
                  transition={{ duration: 0.4, delay: 0.5 + i * 0.12, ease }}
                >
                  <span className="fit-check" aria-hidden="true">→</span>
                  {b}
                </motion.li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── Working style ── */}
      <SectionLabel style={{ marginTop: 72 }}>Working Style</SectionLabel>
      <ul className="style-grid">
        {STYLE.map((s, i) => (
          <li key={s.label} className="style-tile spot" tabIndex={0} data-agent={i < 4 ? `li.${s.label.split(' ')[0].toLowerCase()}` : undefined}>
            <span className="style-icon" aria-hidden="true">{s.icon}</span>
            <span className="style-label">{s.label}</span>
            <span className="style-desc">{s.desc}</span>
          </li>
        ))}
      </ul>
    </AgentSection>
  )
}
