'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import useReducedMotionSafe from './use-reduced-motion-safe'

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]
const USER = 'hike-042'
const COMMAND = `gh repo list ${USER} --public`

const LANG: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f1e05a',
  HTML: '#e34c26',
  Python: '#3572A5',
}

/* My public repositories, newest first. Live = deployed on Vercel. */
const REPOS = [
  {
    name: 'dhanushkumar-portfolio',
    desc: 'This site: Next.js, Framer Motion and a crew of agents that build each section.',
    lang: 'TypeScript',
    live: 'https://dhanushkumar-portfolio-coral.vercel.app',
  },
  {
    name: 'suicidal-ideation-detection-nlp',
    desc: 'NLP risk detection: classical ML, LSTM and DistilBERT, plus a tiered LLM agent workflow. Research only.',
    lang: 'Python',
  },
  {
    name: 'onepiece-atlas',
    desc: 'Interactive WebGL globe of the One Piece world: islands, crews and story links in 3D.',
    lang: 'JavaScript',
    live: 'https://onepiece-atlas.vercel.app',
  },
  {
    name: 'straw-hat-pirate-crew',
    desc: 'A cursor comet trail reveals each Straw Hat’s timeskip form. Plain canvas, no framework.',
    lang: 'HTML',
    live: 'https://straw-hat-pirate-crew.vercel.app',
  },
  {
    name: 'amourai',
    desc: 'AI joke chatbot with two avatars, voice, lip sync and 18 agents. Flask + Groq.',
    lang: 'Python',
    live: 'https://amourai-peach.vercel.app',
  },
]

export default function GithubPanel() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' })
  const reduced = useReducedMotionSafe()
  const [typed, setTyped] = useState(0)

  useEffect(() => {
    if (!inView || reduced) return
    let n = 0
    const t = window.setInterval(() => {
      n += 1
      setTyped(n)
      if (n >= COMMAND.length) window.clearInterval(t)
    }, 32)
    return () => window.clearInterval(t)
  }, [inView, reduced])

  const shown = reduced ? COMMAND.length : typed
  const ready = shown >= COMMAND.length
  const liveCount = REPOS.filter(r => r.live).length

  return (
    <div className="gh-panel" ref={ref} data-agent="div.github">
      <div className="gh-head">
        <span className="gh-avatar font-fraunces" aria-hidden="true">A</span>
        <div className="gh-id">
          <a href={`https://github.com/${USER}`} target="_blank" rel="noopener noreferrer" className="gh-user">
            github.com/{USER}
          </a>
          <span className="gh-bio">AI Automation Engineer · MBA-HR + CSE · recruitment automation, AI tooling and HR tech projects.</span>
        </div>
        <div className="gh-stats font-mono">
          <span>
            <b>{REPOS.length}</b> public
          </span>
          <span>
            <b>{liveCount}</b> live
          </span>
        </div>
      </div>

      <div className="gh-term font-mono">
        <div className="gh-cmd">
          <span className="gh-prompt">arco@ncg ~ $</span> <span>{COMMAND.slice(0, shown)}</span>
          {!ready && <span className="gh-caret" aria-hidden="true" />}
        </div>

        <ul className="gh-list">
          {REPOS.map((r, i) => (
            <motion.li
              key={r.name}
              initial={false}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: 0.35, delay: ready && !reduced ? 0.1 + i * 0.12 : 0, ease }}
            >
              <a className="gh-repo" href={`https://github.com/${USER}/${r.name}`} target="_blank" rel="noopener noreferrer">
                <span className="gh-repo-name">
                  {USER}/<b>{r.name}</b>
                </span>
                <span className="gh-repo-desc">{r.desc}</span>
                <span className="gh-lang">
                  <i style={{ background: LANG[r.lang] }} />
                  {r.lang}
                </span>
              </a>
              {r.live ? (
                <a className="gh-live" href={r.live} target="_blank" rel="noopener noreferrer" aria-label={`${r.name} live site`}>
                  ● live ↗
                </a>
              ) : (
                <span className="gh-live is-code">code</span>
              )}
            </motion.li>
          ))}
        </ul>
        {ready && (
          <motion.p
            className="gh-foot"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: reduced ? 0 : 0.2 + REPOS.length * 0.12 }}
          >
            ✓ {REPOS.length} repositories · {liveCount} deployed on Vercel
          </motion.p>
        )}
      </div>
    </div>
  )
}
