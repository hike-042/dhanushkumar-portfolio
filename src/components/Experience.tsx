'use client'

import { useRef, useState, useEffect } from 'react'
import { motion, useInView, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import WordReveal from './ui/word-reveal'
import SectionLabel from './ui/section-label'
import AgentSection from './ui/agent-section'
import Image from 'next/image'

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]

const LOGO: Record<string, { bg: string; short: string }> = {
  ncg: { bg: '#0f4c81', short: 'NCG' },
  '4good': { bg: '#1c6344', short: '4G' },
  pes: { bg: '#1e3a5f', short: 'PES' },
  nss: { bg: '#7c3d14', short: 'NSS' },
  readers: { bg: '#3d2b5e', short: 'RC' },
  mepco: { bg: '#5b2333', short: 'MS' },
  vol: { bg: '#2f7d4f', short: 'VOL' },
  mb: { bg: '#b4552f', short: 'MB' },
}

/* Photos from the work itself, shown right in the card: no hunting
   through a gallery to see the people and the moments behind a role. */
function Shots({ photos, label }: { photos?: { src: string; w: number; h: number }[]; label: string }) {
  if (!photos?.length) return null
  return (
    <div className={`xp-shots n${photos.length}`}>
      {photos.map((p, i) => (
        <figure key={p.src} className={`xp-shot${p.w / p.h > 2 ? ' is-pano' : ''}`} style={p.w / p.h > 2 ? { aspectRatio: `${p.w} / ${p.h}` } : undefined}>
          <Image src={p.src} alt={`${label}, photo ${i + 1}`} width={p.w} height={p.h} sizes="(max-width: 700px) 90vw, 420px" />
        </figure>
      ))}
    </div>
  )
}

/* Which photo belongs to which piece of work. */
const PH = {
  team: { src: '/gallery/photo8.jpg', w: 1600, h: 1200 },
  mic: { src: '/gallery/photo3.jpg', w: 1280, h: 1920 },
  stage: { src: '/gallery/photo4.jpg', w: 2048, h: 1536 },
  summitTeam: { src: '/gallery/summit-team.jpg', w: 800, h: 199 },
  volGroup: { src: '/gallery/volunteer-group.jpg', w: 1600, h: 1200 },
  volCraft: { src: '/gallery/volunteer-craft.jpg', w: 1200, h: 1600 },
  volCircle: { src: '/gallery/volunteer-circle.jpg', w: 1600, h: 1200 },
  volTeam: { src: '/gallery/volunteer-team.jpg', w: 1600, h: 1200 },
  meetup: { src: '/gallery/movebuddy-meetup.jpg', w: 1600, h: 1200 },
  guest: { src: '/gallery/photo5.jpg', w: 1280, h: 2273 },
  formal: { src: '/gallery/photo6.jpg', w: 2048, h: 1536 },
  meet: { src: '/gallery/photo7.jpeg', w: 720, h: 1280 },
}

function Logo({ id, size = 40 }: { id: string; size?: number }) {
  const l = LOGO[id]
  return (
    <span className="xp-logo" style={{ background: l.bg, width: size, height: size }} aria-hidden="true">
      {l.short}
    </span>
  )
}

/* NCG: one company, two roles. Recruiting first, then automating it. */
const NCG = {
  company: 'Netconnect Global (NCG)',
  url: 'https://netconnectglobal.com',
  photos: [PH.team],
  roles: [
    {
      role: 'Talent Acquisition Intern',
      duration: 'May 2026 – Jul 2026',
      details: [
        'Sourced and screened candidates across technical and non-technical roles',
        'Coordinated interviews and kept candidate pipelines moving',
        'Saw first-hand where recruiters lose hours to repetitive work',
      ],
    },
    {
      role: 'AI Automation Engineer',
      duration: 'Jul 2026 – Present',
      current: true,
      details: [
        'Building the tools TA teams use daily: Boolean / X-Ray sourcing generators, LinkedIn content systems and ATS scoring engines',
        'Integrating AI agents and scripts to take repetitive operational work off people',
        'Working across teams to find automation opportunities and ship reliable systems',
      ],
    },
  ],
}

const WORK = [
  {
    logo: '4good',
    role: 'Project Management Intern',
    company: '4Good.AI',
    duration: 'Feb 2026 – May 2026',
    tag: 'Internship',
    details: [
      'Managed internal workflows and coordination',
      'Wrote structured documentation that made processes clear',
      'Supported execution of operational tasks',
    ],
  },
  {
    logo: 'pes',
    role: 'Corporate Relations Associate',
    company: 'PES University · Placement Cell',
    duration: 'Nov 2025 – Feb 2026',
    tag: 'Placements',
    photos: [PH.formal, PH.meet],
    details: [
      'Reached out to companies for placement opportunities',
      'Coordinated communication between recruiters and students',
      'Made placement outreach faster and more organised',
    ],
  },
]

const CAMPUS = [
  {
    logo: 'pes',
    role: 'Teaching Assistant, Python',
    org: 'PES University',
    duration: 'Aug 2025 – Nov 2025',
    line: 'Ran sessions on variables, loops and conditionals; mentored students and reviewed their code.',
  },
  {
    logo: 'pes',
    role: 'CXO Talks, Core Team',
    org: 'PES University',
    duration: 'Oct 2024 – Nov 2025',
    line: 'Researched speakers, wrote intro content and ran attendance, logistics and the day itself.',
    photos: [PH.mic, PH.guest],
  },
  {
    logo: 'pes',
    role: 'Summit Volunteer, Multi-Domain',
    org: 'PES University',
    duration: '2024 – 2025',
    line: 'HR, Climate, Operations and Marketing summits: logistics, content support and attendee management.',
    photos: [PH.summitTeam, PH.stage],
  },
  {
    logo: 'nss',
    role: 'Executive Committee Member',
    org: 'NSS · Mepco Schlenk',
    duration: '2023 – 2024',
    line: 'Organised community service drives and coordinated volunteer participation.',
  },
  {
    logo: 'readers',
    role: 'Joint Treasurer',
    org: "Reader's Club · Mepco Schlenk",
    duration: '2023 – 2024',
    line: 'Managed the club’s finances and event logistics, and organised literary activities.',
  },
]

/* Outside work and campus: time given to people and communities. */
const COMMUNITY = [
  {
    logo: 'vol',
    role: 'Volunteer, Student Workshop',
    org: 'Parikrma Center for Learning · organised by ',
    link: { text: 'Fly Higher (FHI)', url: 'https://www.flyhigherworld.org' },
    duration: 'Volunteering',
    line: 'A day with the students at Parikrma on hands-on craft activities: cutting, building and making things together, sitting on the floor with them.',
    photos: [PH.volGroup, PH.volCraft, PH.volCircle, PH.volTeam],
  },
  {
    logo: 'mb',
    role: 'Community Meetup',
    org: 'MoveBuddy app launch',
    duration: 'Community',
    line: 'Part of the community meetup that launched MoveBuddy, a new app.',
    photos: [PH.meetup],
  },
]

/* Each role unfolds out of the timeline: the dot pops, a tick draws
   across, then the card opens from the line outwards. */
function Unfold({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const reduced = useReducedMotion()
  if (reduced) return <>{children}</>
  return (
    <>
      <motion.span
        className="xp-tick"
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: '0px 0px -18% 0px' }}
        transition={{ duration: 0.35, delay: delay + 0.15, ease }}
      />
      <motion.div
        initial={{ clipPath: 'inset(0% 100% 0% 0%)', x: -18, opacity: 0.4 }}
        whileInView={{ clipPath: 'inset(-12% -12% -12% -12%)', x: 0, opacity: 1 }}
        viewport={{ once: true, margin: '0px 0px -18% 0px' }}
        transition={{ duration: 0.9, delay: delay + 0.35, ease: [0.76, 0, 0.24, 1] }}
      >
        {children}
      </motion.div>
    </>
  )
}

/* The promotion, played out: the intern title is struck through and the
   new title types in, then the intern card steps back. */
const FROM = 'Talent Acquisition Intern'
const TO = 'AI Automation Engineer'

function usePromotion(inView: boolean) {
  const reduced = useReducedMotion()
  const [stage, setStage] = useState(0) // 0 idle, 1 struck, 2 typing, 3 done
  const [typed, setTyped] = useState(0)
  useEffect(() => {
    if (!inView || reduced) return
    const t1 = window.setTimeout(() => setStage(1), 700)
    const t2 = window.setTimeout(() => setStage(2), 1400)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [inView, reduced])
  useEffect(() => {
    if (stage !== 2) return
    if (typed >= TO.length) {
      const t = window.setTimeout(() => setStage(3), 250)
      return () => window.clearTimeout(t)
    }
    const t = window.setTimeout(() => setTyped(n => n + 1), 45)
    return () => window.clearTimeout(t)
  }, [stage, typed])
  if (reduced) return { stage: 3, typed: TO.length }
  return { stage, typed }
}

function PromoTicker({ stage, typed }: { stage: number; typed: number }) {
  return (
    <div className={`xp-ticker font-mono is-s${stage}`} aria-label={`Promoted from ${FROM} to ${TO}`}>
      <span className="xp-ticker-k">role:</span>
      <span className="xp-ticker-from">{FROM}</span>
      {stage >= 2 && (
        <span className="xp-ticker-to">
          {TO.slice(0, typed)}
          {stage === 2 && <i className="xp-caret" />}
        </span>
      )}
      <span className="xp-ticker-badge">▲ promoted · Jul 2026</span>
    </div>
  )
}

export default function Experience() {
  const railRef = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: railRef, offset: ['start 0.8', 'end 0.45'] })
  const progress = useSpring(scrollYProgress, { stiffness: 60, damping: 22 })
  const headTop = useTransform(progress, v => `${Math.max(0, Math.min(1, v)) * 100}%`)
  const [year, setYear] = useState('May 2026')
  useMotionValueEvent(progress, 'change', v => {
    const rail = railRef.current
    if (!rail) return
    const y = v * rail.offsetHeight
    let label = 'May 2026'
    rail.querySelectorAll<HTMLElement>('[data-year]').forEach(el => {
      if (el.offsetTop <= y + 30) label = el.dataset.year ?? label
    })
    setYear(label)
  })
  const ncgRef = useRef<HTMLDivElement>(null)
  const ncgInView = useInView(ncgRef, { once: true, margin: '0px 0px -30% 0px' })
  const promo = usePromotion(ncgInView)

  return (
    <AgentSection id="experience" word="Journey">
      <SectionLabel>Experience</SectionLabel>
      <h2 className="font-fraunces section-title" data-agent="h2.title">
        <WordReveal text={"Where I've made\nan impact."} />
      </h2>
      <p className="section-sub" data-agent="p.sub">
        From placement outreach and recruiting to building the automation that recruiters use. <mark className="hl">Each step taught me what the next one
        should fix.</mark>
      </p>

      <div className="xp-rail" ref={railRef}>
        <span className="xp-rail-track" aria-hidden="true">
          <motion.span className="xp-rail-fill" style={{ scaleY: progress }} />
        </span>
        <motion.span className="xp-rail-head font-mono" style={{ top: headTop }} aria-hidden="true">
          <i />
          <b>{year}</b>
        </motion.span>

        {/* ── NCG promotion track ── */}
        <article className="xp-item" data-year="May 2026">
          <span className="xp-dot is-current" aria-hidden="true" />
          <Unfold>
          <div ref={ncgRef} className={`xp-card xp-ncg spot is-promo-${promo.stage}`}>
            <header className="xp-head">
              <Logo id="ncg" size={46} />
              <div>
                <a href={NCG.url} target="_blank" rel="noopener noreferrer" className="xp-company">
                  {NCG.company}
                </a>
                <span className="xp-meta font-mono">May 2026 – Present · Bengaluru</span>
              </div>
              <span className="xp-now">
                <i aria-hidden="true" /> Now
              </span>
            </header>

            <PromoTicker stage={promo.stage} typed={promo.typed} />

            <div className="xp-promo">
              {NCG.roles.map((r, i) => (
                <div key={r.role} className={`xp-promo-step${r.current ? ' is-current' : ''}`}>
                  <span className="xp-promo-k font-mono">{i === 0 ? 'started as' : 'now'}</span>
                  <h3>{r.role}</h3>
                  <span className="xp-promo-when font-mono">{r.duration}</span>
                  <ul>
                    {r.details.map(d => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                  {i === 0 && (
                    <motion.span
                      className="xp-promo-arrow font-mono"
                      aria-hidden="true"
                      initial={{ opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true, margin: '-60px' }}
                      transition={{ duration: 0.6, delay: 0.4, ease }}
                    >
                      promoted →
                    </motion.span>
                  )}
                </div>
              ))}
            </div>
            <Shots photos={NCG.photos} label={NCG.company} />
          </div>
          </Unfold>
        </article>

        {WORK.map(w => (
          <article key={w.role} className="xp-item" data-year={w.duration.split(' – ')[0]}>
            <span className="xp-dot" aria-hidden="true" />
            <Unfold>
            <div className="xp-card spot">
              <header className="xp-head">
                <Logo id={w.logo} />
                <div>
                  <h3 className="xp-role">{w.role}</h3>
                  <span className="xp-meta">
                    {w.company} · <span className="font-mono">{w.duration}</span>
                  </span>
                </div>
                <span className="xp-tag">{w.tag}</span>
              </header>
              <ul className="xp-list">
                {w.details.map(d => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
              <Shots photos={w.photos} label={w.role} />
            </div>
            </Unfold>
          </article>
        ))}
      </div>

      {/* ── Campus & community ── */}
      <SectionLabel style={{ marginTop: 64 }}>Campus &amp; Leadership</SectionLabel>
      <div className="xp-campus">
        {CAMPUS.map((c, i) => (
          <article key={c.role} className="xp-mini spot" data-agent={`article.campus-${i + 1}`}>
            <header>
              <Logo id={c.logo} size={32} />
              <span className="xp-mini-when font-mono">{c.duration}</span>
            </header>
            <h3>{c.role}</h3>
            <span className="xp-mini-org">{c.org}</span>
            <p>{c.line}</p>
            <Shots photos={c.photos} label={c.role} />
          </article>
        ))}
      </div>

      {/* ── Community ── */}
      <SectionLabel style={{ marginTop: 56 }}>Community &amp; Volunteering</SectionLabel>
      <div className="xp-campus xp-community">
        {COMMUNITY.map((c, i) => (
          <article key={c.role} className="xp-mini spot" data-agent={`article.community-${i + 1}`}>
            <header>
              <Logo id={c.logo} size={32} />
              <span className="xp-mini-when font-mono">{c.duration}</span>
            </header>
            <h3>{c.role}</h3>
            <span className="xp-mini-org">{c.org}{c.link && <a href={c.link.url} target="_blank" rel="noopener noreferrer">{c.link.text}</a>}</span>
            <p>{c.line}</p>
            <Shots photos={c.photos} label={c.role} />
          </article>
        ))}
      </div>
    </AgentSection>
  )
}
