'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import AgentSection from './ui/agent-section'
import SectionLabel from './ui/section-label'
import WordReveal from './ui/word-reveal'
import useReducedMotionSafe from './ui/use-reduced-motion-safe'

/*
 * "Run my ATS on your JD": a small, honest keyword scorer, the same idea as
 * the ATS scoring engines I build at work. Paste a job description and it
 * highlights every requirement it recognises, scores the match against my
 * resume and lists the gaps. Runs entirely in the browser.
 */

const EMAIL = 'official.dhanushkumar.r@gmail.com'
const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]

type Cat = 'ai' | 'ta' | 'ops' | 'people'
const CATS: Record<Cat, string> = {
  ai: 'Automation & AI',
  ta: 'Talent & HR',
  ops: 'Ops & tools',
  people: 'People',
}

interface Skill {
  id: string
  label: string
  cat: Cat
  terms: string[]
}

/* What's on my resume, with the ways a JD tends to say it. */
const MINE: Skill[] = [
  { id: 'python', label: 'Python', cat: 'ai', terms: ['python'] },
  { id: 'n8n', label: 'n8n', cat: 'ai', terms: ['n8n'] },
  { id: 'zapier', label: 'Zapier', cat: 'ai', terms: ['zapier', 'make.com', 'no-code', 'low-code'] },
  { id: 'workflow', label: 'Workflow automation', cat: 'ai', terms: ['workflow automation', 'workflow', 'workflows', 'automation', 'automate', 'automating', 'automated'] },
  { id: 'rpa', label: 'Process automation (RPA)', cat: 'ai', terms: ['rpa', 'process automation', 'robotic process'] },
  { id: 'llm', label: 'LLMs & prompting', cat: 'ai', terms: ['llm', 'llms', 'large language model', 'gpt', 'openai', 'generative ai', 'genai', 'gen ai', 'prompt engineering', 'prompting', 'prompts', 'groq'] },
  { id: 'agents', label: 'AI agents', cat: 'ai', terms: ['ai agents', 'ai agent', 'agentic', 'multi-agent', 'agents'] },
  { id: 'ai', label: 'AI tooling', cat: 'ai', terms: ['artificial intelligence', 'ai tools', 'ai tooling', 'ai-powered', 'ai'] },
  { id: 'api', label: 'APIs & webhooks', cat: 'ai', terms: ['rest api', 'apis', 'api', 'webhooks', 'webhook', 'integrations', 'integration', 'integrate'] },
  { id: 'fastapi', label: 'FastAPI / Flask', cat: 'ai', terms: ['fastapi', 'flask'] },
  { id: 'web', label: 'Next.js / React / TypeScript', cat: 'ai', terms: ['next.js', 'nextjs', 'react', 'typescript', 'javascript'] },
  { id: 'ml', label: 'NLP & ML', cat: 'ai', terms: ['nlp', 'natural language', 'machine learning', 'ml', 'scikit-learn', 'distilbert', 'transformers', 'classification'] },
  { id: 'ta', label: 'Talent acquisition', cat: 'ta', terms: ['talent acquisition', 'recruitment', 'recruiting', 'recruiter', 'full-cycle', 'full cycle', 'end-to-end hiring', 'hiring'] },
  { id: 'sourcing', label: 'Sourcing', cat: 'ta', terms: ['sourcing', 'source candidates', 'passive candidates', 'talent pipeline'] },
  { id: 'boolean', label: 'Boolean & X-Ray search', cat: 'ta', terms: ['boolean', 'x-ray', 'xray'] },
  { id: 'linkedin', label: 'LinkedIn Recruiter', cat: 'ta', terms: ['linkedin recruiter', 'linkedin'] },
  { id: 'ats', label: 'ATS', cat: 'ta', terms: ['applicant tracking', 'ats'] },
  { id: 'jd', label: 'JD writing & analysis', cat: 'ta', terms: ['job descriptions', 'job description', 'jds', 'jd'] },
  { id: 'screening', label: 'Screening', cat: 'ta', terms: ['screening', 'screen candidates', 'shortlisting', 'shortlist'] },
  { id: 'interviews', label: 'Interview coordination', cat: 'ta', terms: ['interview coordination', 'interview scheduling', 'scheduling interviews', 'interviews', 'interview'] },
  { id: 'campus', label: 'Campus hiring', cat: 'ta', terms: ['campus hiring', 'campus recruitment', 'campus', 'university relations', 'placements'] },
  { id: 'brand', label: 'Employer branding', cat: 'ta', terms: ['employer branding', 'employer brand', 'linkedin content'] },
  { id: 'hra', label: 'HR analytics', cat: 'ta', terms: ['hr analytics', 'people analytics', 'hiring metrics', 'recruitment metrics', 'analytics', 'metrics'] },
  { id: 'onboarding', label: 'Onboarding', cat: 'ta', terms: ['onboarding'] },
  { id: 'hr', label: 'HR / people ops', cat: 'ta', terms: ['human resources', 'people operations', 'people ops', 'hr tech', 'hrtech', 'hr'] },
  { id: 'excel', label: 'Excel & reporting', cat: 'ops', terms: ['ms excel', 'excel', 'spreadsheets', 'reporting', 'reports'] },
  { id: 'gws', label: 'Google Workspace', cat: 'ops', terms: ['google workspace', 'google sheets', 'g suite', 'gsuite'] },
  { id: 'process', label: 'Process design & SOPs', cat: 'ops', terms: ['process design', 'process improvement', 'sops', 'sop', 'standard operating', 'documentation'] },
  { id: 'quality', label: 'Quality management (ISO)', cat: 'ops', terms: ['quality management', 'iso'] },
  { id: 'canva', label: 'Canva', cat: 'ops', terms: ['canva'] },
  { id: 'stakeholders', label: 'Stakeholder management', cat: 'people', terms: ['stakeholder management', 'stakeholders', 'stakeholder', 'hiring managers', 'cross-functional', 'cross functional'] },
  { id: 'comms', label: 'Communication', cat: 'people', terms: ['communication skills', 'communication', 'communicate', 'presentation', 'public speaking'] },
  { id: 'lead', label: 'Leadership', cat: 'people', terms: ['leadership', 'lead a team', 'team lead', 'mentoring'] },
  { id: 'collab', label: 'Collaboration', cat: 'people', terms: ['collaboration', 'collaborate', 'teamwork', 'team player'] },
]

/* Things a JD often asks for that are honestly not on my resume (yet). */
const GAPS: Skill[] = [
  { id: 'java', label: 'Java', cat: 'ai', terms: ['java'] },
  { id: 'cloud', label: 'AWS / Azure / GCP', cat: 'ai', terms: ['aws', 'azure', 'gcp', 'google cloud'] },
  { id: 'k8s', label: 'Kubernetes', cat: 'ai', terms: ['kubernetes', 'k8s'] },
  { id: 'golang', label: 'Go / Rust', cat: 'ai', terms: ['golang', 'rust'] },
  { id: 'uipath', label: 'UiPath / Automation Anywhere', cat: 'ai', terms: ['uipath', 'automation anywhere', 'blue prism'] },
  { id: 'salesforce', label: 'Salesforce', cat: 'ops', terms: ['salesforce'] },
  { id: 'workday', label: 'Workday / SuccessFactors', cat: 'ta', terms: ['workday', 'successfactors', 'sap'] },
  { id: 'bi', label: 'Tableau / Power BI', cat: 'ops', terms: ['tableau', 'power bi', 'powerbi'] },
  { id: 'payroll', label: 'Payroll & compliance', cat: 'ta', terms: ['payroll', 'statutory compliance'] },
]

const SAMPLES = [
  {
    role: 'AI Automation Engineer',
    text: `AI Automation Engineer
We are looking for an engineer to design workflow automation with n8n and Zapier, integrate LLM APIs and build AI agents that take repetitive work off our teams. You will write Python, work with REST APIs and webhooks, and own clear documentation for every workflow. FastAPI experience is a plus, and familiarity with AWS is nice to have. Strong communication and stakeholder management are essential.`,
  },
  {
    role: 'Talent Acquisition Specialist',
    text: `Talent Acquisition Specialist
You will run full-cycle recruitment for tech roles: sourcing passive candidates with Boolean and X-Ray search, managing pipelines in LinkedIn Recruiter and our ATS, screening, and interview coordination with hiring managers. Campus hiring and employer branding experience preferred. Comfortable with MS Excel reporting; Workday experience is a bonus.`,
  },
  {
    role: 'HR Tech Analyst',
    text: `HR Tech / People Ops Analyst
Join our people operations team to improve HR processes with automation. You will map and redesign hiring workflows, write SOPs, build onboarding trackers in Google Workspace, track recruitment metrics, and present insights to stakeholders. Python scripting is a plus; Power BI dashboards are expected.`,
  },
]

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/* One regex over every term, longest first, matched on word boundaries. */
const ALL = [...MINE.map(s => ({ ...s, mine: true })), ...GAPS.map(s => ({ ...s, mine: false }))]
const TERM_INDEX = new Map<string, { id: string; mine: boolean }>()
ALL.forEach(s => s.terms.forEach(t => TERM_INDEX.set(t, { id: s.id, mine: s.mine })))
const TERMS = [...TERM_INDEX.keys()].sort((a, b) => b.length - a.length)
const RE = new RegExp(`(?<![\\w-])(${TERMS.map(escape).join('|')})(?![\\w-])`, 'gi')

interface Seg {
  text: string
  hit?: { id: string; mine: boolean }
}

function analyse(text: string) {
  const segs: Seg[] = []
  const found = new Map<string, number>()
  let last = 0
  for (const m of text.matchAll(RE)) {
    const i = m.index ?? 0
    const hit = TERM_INDEX.get(m[0].toLowerCase())
    if (!hit) continue
    if (i > last) segs.push({ text: text.slice(last, i) })
    segs.push({ text: m[0], hit })
    found.set(hit.id, (found.get(hit.id) ?? 0) + 1)
    last = i + m[0].length
  }
  if (last < text.length) segs.push({ text: text.slice(last) })

  const matched = MINE.filter(s => found.has(s.id))
  const gaps = GAPS.filter(s => found.has(s.id))
  const recognised = matched.length + gaps.length
  const score = recognised ? Math.round((matched.length / recognised) * 100) : 0
  const byCat = (Object.keys(CATS) as Cat[]).map(c => {
    const m = matched.filter(s => s.cat === c).length
    const g = gaps.filter(s => s.cat === c).length
    return { cat: c, m, total: m + g }
  })
  return { segs, matched, gaps, recognised, score, byCat }
}

const verdict = (score: number, recognised: number) => {
  if (recognised < 3) return 'Not enough recognised requirements to call it. Paste the full JD?'
  if (score >= 85) return 'Strong match. This reads like my job description.'
  if (score >= 65) return 'Good match, with a couple of things I’d pick up fast.'
  if (score >= 45) return 'Partial match. Worth a conversation about the gaps.'
  return 'Light match on paper. Happy to talk about how I’d close the gaps.'
}

const SCAN_MS = 1500

export default function FitCheck() {
  const [text, setText] = useState(SAMPLES[0].text)
  const [sample, setSample] = useState<number | null>(0)
  const [run, setRun] = useState(0) // bumps on each scan
  const [scanning, setScanning] = useState(false)
  const [revealed, setRevealed] = useState(0) // segments revealed by the scan line
  const [shownScore, setShownScore] = useState(0)
  const still = useReducedMotionSafe()
  const textRef = useRef<HTMLTextAreaElement>(null)

  const [result, setResult] = useState<ReturnType<typeof analyse> | null>(null)
  const segCount = result?.segs.length ?? 0

  // Scan: reveal highlights segment by segment, then count the score up.
  useEffect(() => {
    if (!run || !result) return
    const timers: number[] = []
    if (still) {
      timers.push(
        window.setTimeout(() => {
          setRevealed(segCount)
          setShownScore(result.score)
          setScanning(false)
        }, 0),
      )
      return () => timers.forEach(t => window.clearTimeout(t))
    }
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / SCAN_MS)
      setRevealed(Math.round(k * segCount))
      if (k < 1) raf = requestAnimationFrame(tick)
      else {
        const s0 = performance.now()
        const count = (n: number) => {
          const c = Math.min(1, (n - s0) / 700)
          setShownScore(Math.round(result.score * (1 - Math.pow(1 - c, 3))))
          if (c < 1) raf = requestAnimationFrame(count)
          else setScanning(false)
        }
        raf = requestAnimationFrame(count)
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [run, result, segCount, still])

  const scan = () => {
    if (!text.trim()) {
      textRef.current?.focus()
      return
    }
    setRevealed(0)
    setShownScore(0)
    setScanning(true)
    setResult(analyse(text))
    setRun(r => r + 1)
  }

  const pickSample = (i: number) => {
    setSample(i)
    setText(SAMPLES[i].text)
    setRun(0)
    setResult(null)
    setScanning(false)
  }

  const editing = !run
  const done = !!result && !scanning
  const role = sample !== null ? SAMPLES[sample].role : text.trim().split('\n')[0].slice(0, 60)
  const mail = `mailto:${EMAIL}?subject=${encodeURIComponent(`Hi Dhanush: ${role}${result ? ` (${result.score}% ATS match)` : ''}`)}`
  const R = 52
  const C = 2 * Math.PI * R

  return (
    <AgentSection id="fit-check">
      <SectionLabel>Fit Check</SectionLabel>
      <h2 className="font-fraunces section-title" data-agent="h2.title">
        <WordReveal text={'Run my ATS\non your JD.'} />
      </h2>
      <p className="section-sub" data-agent="p.sub">
        I build ATS scoring engines for a living, so here is a small one pointed at me. Paste a job description and it highlights every
        requirement it recognises, scores the match against my resume and is honest about the gaps. It runs in your browser; nothing you
        paste is sent anywhere.
      </p>

      <div className="fc" data-agent="div.ats">
        <div className="fc-left">
          <div className="fc-bar font-mono">
            <span className="flow-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>ats-scan · job_description.txt</span>
            {!editing && (
              <button
                type="button"
                className="fc-edit"
                onClick={() => {
                  setRun(0)
                  setResult(null)
                  setScanning(false)
                }}
              >
                edit
              </button>
            )}
          </div>

          <div className="fc-samples" role="group" aria-label="Sample job descriptions">
            <span className="font-mono">try</span>
            {SAMPLES.map((s, i) => (
              <button key={s.role} type="button" className={`fc-chip${sample === i ? ' is-on' : ''}`} onClick={() => pickSample(i)}>
                {s.role}
              </button>
            ))}
          </div>

          <div className="fc-doc">
            {editing ? (
              <textarea
                ref={textRef}
                className="fc-input"
                value={text}
                onChange={e => {
                  setText(e.target.value)
                  setSample(null)
                }}
                placeholder="Paste a job description here…"
                aria-label="Job description"
                spellCheck={false}
              />
            ) : (
              <div className="fc-read" aria-label="Job description with matched requirements highlighted">
                {result?.segs.map((s, i) =>
                  s.hit ? (
                    <mark key={i} className={`${s.hit.mine ? 'is-mine' : 'is-gap'}${i < revealed ? ' is-on' : ''}`}>
                      {s.text}
                    </mark>
                  ) : (
                    <span key={i}>{s.text}</span>
                  ),
                )}
                {scanning && !still && (
                  <motion.span
                    className="fc-scanline"
                    initial={{ top: '0%' }}
                    animate={{ top: '100%' }}
                    transition={{ duration: SCAN_MS / 1000, ease: 'linear' }}
                    aria-hidden="true"
                  />
                )}
              </div>
            )}
          </div>

          <div className="fc-actions">
            <button type="button" className="fc-run" onClick={scan} disabled={scanning}>
              {scanning ? 'Scanning…' : run ? 'Scan again' : 'Run ATS scan'} <span aria-hidden="true">→</span>
            </button>
            <span className="fc-legend font-mono">
              <i className="is-mine" /> on my resume <i className="is-gap" /> not yet
            </span>
          </div>
        </div>

        <div className="fc-right" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {!result ? (
              <motion.div key="idle" className="fc-idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="fc-ring is-idle" aria-hidden="true">
                  <svg viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r={R} className="fc-ring-bg" />
                  </svg>
                  <span className="font-fraunces">?</span>
                </div>
                <p>Pick a sample role or paste your own JD, then run the scan.</p>
              </motion.div>
            ) : (
              <motion.div
                key={`res-${run}`}
                className="fc-result"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease }}
              >
                <div className="fc-score">
                  <div className="fc-ring" aria-hidden="true">
                    <svg viewBox="0 0 120 120">
                      <circle cx="60" cy="60" r={R} className="fc-ring-bg" />
                      <circle
                        cx="60"
                        cy="60"
                        r={R}
                        className="fc-ring-fg"
                        style={{ strokeDasharray: C, strokeDashoffset: C * (1 - shownScore / 100) }}
                      />
                    </svg>
                    <span className="font-fraunces">
                      {shownScore}
                      <small>%</small>
                    </span>
                  </div>
                  <div>
                    <span className="fc-k font-mono">keyword match</span>
                    <p className="fc-verdict">{done ? verdict(result.score, result.recognised) : 'Scanning requirements…'}</p>
                    <span className="fc-meta font-mono">
                      {done ? `${result.matched.length} of ${result.recognised} recognised requirements on my resume` : 'reading the JD…'}
                    </span>
                  </div>
                </div>

                <div className="fc-cats">
                  {result.byCat
                    .filter(c => c.total)
                    .map(c => (
                      <div key={c.cat} className="fc-cat">
                        <span>{CATS[c.cat]}</span>
                        <span className="fc-cat-bar">
                          <i style={{ transform: `scaleX(${done ? c.m / c.total : 0})` }} />
                        </span>
                        <span className="font-mono">
                          {c.m}/{c.total}
                        </span>
                      </div>
                    ))}
                </div>

                <div className="fc-lists">
                  <div>
                    <span className="fc-k font-mono">matched</span>
                    <div className="fc-tags">
                      {result.matched.map((s, i) => (
                        <motion.em
                          key={s.id}
                          className="is-mine"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={done ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                          transition={{ duration: 0.25, delay: done && !still ? i * 0.03 : 0 }}
                        >
                          {s.label}
                        </motion.em>
                      ))}
                      {!result.matched.length && <span className="fc-none">none recognised</span>}
                    </div>
                  </div>
                  {done && result.gaps.length > 0 && (
                    <div>
                      <span className="fc-k font-mono">not on my resume yet</span>
                      <div className="fc-tags">
                        {result.gaps.map(s => (
                          <em key={s.id} className="is-gap">
                            {s.label}
                          </em>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <a href={mail} className={`fc-cta${done ? ' is-on' : ''}`}>
                  Send me this role <span aria-hidden="true">↗</span>
                </a>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      <p className="fc-note">
        A simple keyword matcher, like a first-pass ATS: it reads words, not context. The conversation is where the real fit shows.
      </p>
    </AgentSection>
  )
}
