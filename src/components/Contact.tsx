'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import WordReveal from './ui/word-reveal'
import SectionLabel from './ui/section-label'
import AgentSection from './ui/agent-section'
import Roll from './ui/roll'

const EMAIL = 'official.dhanushkumar.r@gmail.com'

const LINKS = [
  { key: 'mail', href: `mailto:${EMAIL}`, title: 'Email', label: EMAIL, gif: '/icons/mail.gif', png: '/icons/mail.png', hint: 'click to copy' },
  { key: 'linkedin', href: 'https://www.linkedin.com/in/dhanush-kumar-97a6b5182/', title: 'LinkedIn', label: 'in/dhanush-kumar-97a6b5182', gif: '/icons/linkedin.gif', png: '/icons/linkedin.png', hint: 'connect ↗' },
  { key: 'github', href: 'https://github.com/hike-042', title: 'GitHub', label: 'github.com/hike-042', gif: '/icons/github.gif', png: '/icons/github.png', hint: 'see the code ↗' },
]

const TOPICS = ['An automation project', 'A role on your team', 'Hiring & TA tooling', 'Just saying hi']

function useBengaluruTime() {
  const [now, setNow] = useState<string | null>(null)
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })
    const tick = () => setNow(fmt.format(new Date()))
    tick()
    const t = window.setInterval(tick, 15000)
    return () => window.clearInterval(t)
  }, [])
  return now
}

export default function Contact() {
  const [hovered, setHovered] = useState<string | null>(null)
  const [toast, setToast] = useState(false)
  const [topic, setTopic] = useState(0)
  const time = useBengaluruTime()

  function copyMail(e: React.MouseEvent) {
    // Copy when the clipboard is available; otherwise let the mailto open.
    if (!navigator.clipboard) return
    e.preventDefault()
    navigator.clipboard.writeText(EMAIL).then(() => {
      setToast(true)
      window.setTimeout(() => setToast(false), 2400)
    })
  }

  const compose = `mailto:${EMAIL}?subject=${encodeURIComponent(`Hi Dhanush: ${TOPICS[topic]}`)}`

  return (
    <AgentSection id="contact" word="Hello">
      <SectionLabel>Contact</SectionLabel>
      <h2 className="font-fraunces ct-title" data-agent="h2.title">
        <WordReveal text={"Let's build something\nthat gives people\ntheir time back."} pressure />
      </h2>

      <div className="ct-grid">
        {/* ── Left: status + compose ── */}
        <div className="ct-left">
          <div className="ct-status spot" data-agent="div.status">
            <span className="ct-live">
              <i aria-hidden="true" /> Open to AI Automation &amp; Engineering roles
            </span>
            <dl className="ct-facts">
              <div>
                <dt className="font-mono">based in</dt>
                <dd>Bengaluru, India</dd>
              </div>
              <div>
                <dt className="font-mono">local time</dt>
                <dd className="font-mono">{time ?? '--:--'} IST</dd>
              </div>
              <div>
                <dt className="font-mono">now at</dt>
                <dd>Netconnect Global</dd>
              </div>
            </dl>
          </div>

          <div className="ct-compose spot" data-agent="form.compose">
            <p className="ct-compose-k font-mono">what&apos;s on your mind?</p>
            <div className="ct-topics" role="radiogroup" aria-label="Email topic">
              {TOPICS.map((t, i) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={i === topic}
                  className={`ct-topic${i === topic ? ' is-on' : ''}`}
                  onClick={() => setTopic(i)}
                >
                  {t}
                </button>
              ))}
            </div>
            <div className="ct-preview font-mono" aria-live="polite">
              <span>subject:</span> Hi Dhanush: {TOPICS[topic]}
            </div>
            <a className="ct-send" href={compose}>
              <Roll>Write the email</Roll> <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>

        {/* ── Right: links ── */}
        <ul className="ct-links">
          {LINKS.map(l => (
            <li key={l.key} data-agent={`a.${l.key}`}>
              <a
                href={l.href}
                target={l.key !== 'mail' ? '_blank' : undefined}
                rel={l.key !== 'mail' ? 'noopener noreferrer' : undefined}
                onClick={l.key === 'mail' ? copyMail : undefined}
                onMouseEnter={() => setHovered(l.key)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(l.key)}
                onBlur={() => setHovered(null)}
                className="ct-link"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={hovered === l.key ? l.gif : l.png} alt="" className={`ct-icon${hovered === l.key ? ' is-anim' : ''}`} />
                <span className="ct-link-text">
                  <span className="ct-link-title font-fraunces">{l.title}</span>
                  <span className="ct-link-label">{l.label}</span>
                </span>
                <span className="ct-link-hint font-mono">{l.hint}</span>
                <span className="ct-arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            key="toast"
            className="ct-toast"
            role="status"
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          >
            ✓ Email copied: {EMAIL}
          </motion.div>
        )}
      </AnimatePresence>
    </AgentSection>
  )
}
