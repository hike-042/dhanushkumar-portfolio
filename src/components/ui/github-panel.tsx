'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import useReducedMotionSafe from './use-reduced-motion-safe'

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]
const USER = 'hike-042'

const LANG: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  HTML: '#e34c26',
  Python: '#3572A5',
}

interface Repo {
  name: string
  title: string
  desc: string
  lang: string
  stack: string[]
  live?: string
}

/* My public, personal repositories. Live = deployed on Vercel. */
const REPOS: Repo[] = [
  {
    name: 'dhanushkumar-portfolio',
    title: 'This portfolio',
    desc: 'The site you are on: Next.js, Framer Motion and a crew of agents that build each section as you scroll.',
    lang: 'TypeScript',
    stack: ['Next.js', 'React', 'Framer Motion'],
    live: 'https://dhanushkumar-portfolio-coral.vercel.app',
  },
  {
    name: 'onepiece-atlas',
    title: 'Grand Line Atlas',
    desc: 'An interactive WebGL globe of the One Piece world: islands, crews and story links in 3D.',
    lang: 'JavaScript',
    stack: ['Three.js', '3d-force-graph', 'Vite'],
    live: 'https://onepiece-atlas.vercel.app',
  },
  {
    name: 'amourai',
    title: 'AmourAI',
    desc: 'A joke chatbot with two avatars, voice, lip sync and 18 agents working behind the scenes.',
    lang: 'Python',
    stack: ['Flask', 'Groq', 'Agents'],
    live: 'https://amourai-peach.vercel.app',
  },
  {
    name: 'straw-hat-pirate-crew',
    title: 'Straw Hat Timeskip',
    desc: 'A cursor comet trail reveals each Straw Hat’s timeskip form. Plain canvas, no framework.',
    lang: 'HTML',
    stack: ['Canvas', 'JavaScript'],
    live: 'https://straw-hat-pirate-crew.vercel.app',
  },
  {
    name: 'suicidal-ideation-detection-nlp',
    title: 'Ideation Detection (NLP)',
    desc: 'Risk-tier classification with classical ML, LSTM and DistilBERT, plus a tiered LLM agent review. Research only.',
    lang: 'Python',
    stack: ['DistilBERT', 'FastAPI', 'scikit-learn'],
  },
]

const LIVE_STEPS = ['push', 'build', 'deploy', 'live']
const CODE_STEPS = ['push', 'train', 'evaluate', 'report']
const CYCLE_MS = 5200

const langShare = (() => {
  const m = new Map<string, number>()
  REPOS.forEach(r => m.set(r.lang, (m.get(r.lang) ?? 0) + 1))
  return [...m.entries()].map(([lang, n]) => ({ lang, pct: (n / REPOS.length) * 100 }))
})()

export default function GithubPanel() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '-80px' })
  const still = useReducedMotionSafe()
  const [active, setActive] = useState(0)
  const [auto, setAuto] = useState(true)
  const [hover, setHover] = useState(false)
  const [typed, setTyped] = useState(0)
  const [step, setStep] = useState(0)

  const repo = REPOS[active]
  const command = `git push origin main`
  const steps = repo.live ? LIVE_STEPS : CODE_STEPS

  // Type the command, then run the pipeline, for each repo shown.
  useEffect(() => {
    if (!inView || still) return
    let n = 0
    const timers: number[] = [
      window.setTimeout(() => {
        setTyped(0)
        setStep(0)
      }, 0),
    ]
    const type = window.setInterval(() => {
      n += 1
      setTyped(n)
      if (n >= command.length) {
        window.clearInterval(type)
        steps.forEach((_, i) => timers.push(window.setTimeout(() => setStep(i + 1), 380 * (i + 1))))
      }
    }, 34)
    return () => {
      window.clearInterval(type)
      timers.forEach(t => window.clearTimeout(t))
    }
  }, [active, inView, still, command.length, steps])

  // Auto-cycle through the repos until the visitor picks one.
  useEffect(() => {
    if (!auto || hover || !inView || still) return
    const t = window.setTimeout(() => setActive(a => (a + 1) % REPOS.length), CYCLE_MS)
    return () => window.clearTimeout(t)
  }, [active, auto, hover, inView, still])

  const pick = (i: number) => {
    setAuto(false)
    setActive(i)
  }

  const typedShown = still ? command.length : typed
  const stepShown = still ? steps.length : step
  const liveCount = REPOS.filter(r => r.live).length
  const done = stepShown >= steps.length

  return (
    <div className="gh-panel lab" ref={ref} data-agent="div.github" onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      <div className="gh-head">
        <span className="gh-avatar font-fraunces" aria-hidden="true">
          DK
        </span>
        <div className="gh-id">
          <span className="lab-kicker font-mono">Side projects · built after hours</span>
          <a href={`https://github.com/${USER}`} target="_blank" rel="noopener noreferrer" className="gh-user">
            github.com/{USER} ↗
          </a>
        </div>
        <div className="gh-stats font-mono">
          <span>
            <b>{REPOS.length}</b> public
          </span>
          <span>
            <b>{liveCount}</b> live
          </span>
          <span>
            <b>{langShare.length}</b> languages
          </span>
        </div>
      </div>

      <div className="lab-langs" aria-label="Languages across public repos">
        <div className="lab-langbar">
          {langShare.map(l => (
            <motion.i
              key={l.lang}
              style={{ background: LANG[l.lang] }}
              initial={{ width: 0 }}
              animate={{ width: inView || still ? `${l.pct}%` : 0 }}
              transition={{ duration: 0.9, ease }}
            />
          ))}
        </div>
        <div className="lab-legend font-mono">
          {langShare.map(l => (
            <span key={l.lang}>
              <i style={{ background: LANG[l.lang] }} />
              {l.lang} <em>{Math.round(l.pct)}%</em>
            </span>
          ))}
        </div>
      </div>

      <div className="lab-body">
        <div className="lab-repos" role="tablist" aria-label="Repositories">
          {REPOS.map((r, i) => (
            <button
              key={r.name}
              type="button"
              role="tab"
              aria-selected={i === active}
              className={`lab-repo${i === active ? ' is-active' : ''}`}
              onClick={() => pick(i)}
            >
              {i === active && <motion.span layoutId="lab-repo-pill" className="lab-repo-pill" transition={{ duration: 0.4, ease }} />}
              <span className="lab-repo-dot" style={{ background: LANG[r.lang] }} />
              <span className="lab-repo-name font-mono">{r.name}</span>
              <span className={`lab-repo-tag font-mono${r.live ? ' is-live' : ''}`}>{r.live ? 'live' : 'code'}</span>
              {i === active && auto && !hover && !still && inView && (
                <i className="lab-repo-timer" style={{ animationDuration: `${CYCLE_MS}ms` }} />
              )}
            </button>
          ))}
        </div>

        <div className="lab-stage" role="tabpanel">
          <div className="gh-term font-mono">
            <div className="gh-cmd">
              <span className="gh-prompt">dhanush@lab</span> <span className="lab-path">~/{repo.name}</span>{' '}
              <span className="gh-prompt">$</span> <span>{command.slice(0, typedShown)}</span>
              {typedShown < command.length && <span className="gh-caret" aria-hidden="true" />}
            </div>

            <ol className="lab-pipe">
              {steps.map((s, i) => {
                const state = stepShown > i ? 'is-done' : stepShown === i && typedShown >= command.length ? 'is-run' : ''
                return (
                  <li key={s} className={state}>
                    <span className="lab-node">{stepShown > i ? '✓' : i + 1}</span>
                    <span>{s}</span>
                    {i < steps.length - 1 && <span className="lab-wire" />}
                  </li>
                )
              })}
            </ol>
            <p className={`lab-status${done ? ' is-done' : ''}`}>
              {done ? (repo.live ? `✓ deployed on Vercel · ${repo.live.replace('https://', '')}` : '✓ results in the repo README') : '… running'}
            </p>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={repo.name}
              className="lab-info"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease }}
            >
              <h4 className="font-fraunces">{repo.title}</h4>
              <p>{repo.desc}</p>
              <div className="lab-stack">
                <span className="gh-lang font-mono">
                  <i style={{ background: LANG[repo.lang] }} />
                  {repo.lang}
                </span>
                {repo.stack.map(s => (
                  <em key={s}>{s}</em>
                ))}
              </div>
              <div className="lab-links">
                {repo.live && (
                  <a href={repo.live} target="_blank" rel="noopener noreferrer" className="pj-link is-live">
                    Open live site ↗
                  </a>
                )}
                <a href={`https://github.com/${USER}/${repo.name}`} target="_blank" rel="noopener noreferrer" className="pj-link">
                  View code ↗
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
