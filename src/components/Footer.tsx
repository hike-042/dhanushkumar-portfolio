'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useScroll, useTransform, type MotionValue } from 'framer-motion'
import { smoothScrollTo } from './ui/smooth-scroll'
import SkillPit from './ui/skill-pit'
import Roll from './ui/roll'

const EMAIL = 'official.dhanushkumar.r@gmail.com'
const NAME = 'Dhanush.'
const LINKS = [
  { label: 'Email', href: `mailto:${EMAIL}` },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/dhanush-kumar-97a6b5182/' },
  { label: 'GitHub', href: 'https://github.com/hike-042' },
  { label: 'Blog', href: 'https://dhanushkumarr.blogspot.com/' },
]

function useClock() {
  const [now, setNow] = useState<string | null>(null)
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' })
    const tick = () => setNow(fmt.format(new Date()))
    tick()
    const t = window.setInterval(tick, 1000)
    return () => window.clearInterval(t)
  }, [])
  return now
}

function Letter({ ch, i, n, progress }: { ch: string; i: number; n: number; progress: MotionValue<number> }) {
  const start = 0.3 + (i / n) * 0.35
  const y = useTransform(progress, [start, Math.min(start + 0.3, 1)], ['105%', '0%'])
  const rotate = useTransform(progress, [start, Math.min(start + 0.3, 1)], [12, 0])
  return (
    <span className="ft-ch-mask">
      <motion.span className="ft-ch" style={{ y, rotate }}>
        {ch}
      </motion.span>
    </span>
  )
}

/* Curtain footer: the page lifts away at the end to uncover a footer that
   has been sitting underneath all along (a fixed layer clipped by its
   wrapper). As it is uncovered the giant name rises letter by letter. */
export default function Footer() {
  const ref = useRef<HTMLElement>(null)
  const fixedRef = useRef<HTMLDivElement>(null)
  const wordRef = useRef<HTMLDivElement>(null)
  const time = useClock()
  // 0 when the footer's top meets the bottom of the screen, 1 when it is fully uncovered.
  const { scrollY } = useScroll()
  const scrollYProgress = useMotionValue(0)
  useEffect(() => {
    const measure = () => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const v = (window.innerHeight - r.top) / Math.max(1, r.height)
      const p = Math.max(0, Math.min(1, v))
      scrollYProgress.set(p)
      // Floating buttons step aside while the footer is on screen.
      document.documentElement.classList.toggle('at-footer', p > 0.3)
    }
    measure()
    const unsub = scrollY.on('change', measure)
    window.addEventListener('resize', measure)
    return () => {
      unsub()
      window.removeEventListener('resize', measure)
      document.documentElement.classList.remove('at-footer')
    }
  }, [scrollY, scrollYProgress])
  const innerY = useTransform(scrollYProgress, [0, 1], ['-35%', '0%'])
  const shade = useTransform(scrollYProgress, [0, 0.9], [0.75, 0])
  const letters = NAME.split('')

  return (
    <footer ref={ref} className="ft" aria-label="Footer">
      <div ref={fixedRef} className="ft-fixed">
        <motion.div className="ft-inner" style={{ y: innerY }}>
          <div className="ft-top">
            <div>
              <span className="ft-kicker font-mono">Got a workflow eating your week?</span>
              <a className="ft-cta font-fraunces" href={`mailto:${EMAIL}?subject=${encodeURIComponent('Hi Dhanush')}`} data-magnetic data-cursor="Write">
                <Roll>Let’s talk</Roll> <span aria-hidden="true">→</span>
              </a>
            </div>
            <nav className="ft-links" aria-label="Elsewhere">
              {LINKS.map(l => (
                <a key={l.label} className="ft-link" href={l.href} target={l.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer">
                  <Roll>{l.label}</Roll>
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </nav>
          </div>

          <span className="ft-pit-hint font-mono" aria-hidden="true">psst, the skills are throwable</span>
          <div ref={wordRef} className="ft-word font-fraunces" aria-label="Dhanush">
            {letters.map((ch, i) => (
              <Letter key={i} ch={ch} i={i} n={letters.length} progress={scrollYProgress} />
            ))}
          </div>

          <div className="ft-bottom font-mono">
            <span>© 2026 Dhanush Kumar R</span>
            <span className="ft-status">
              <span className="status-dot" /> Open to AI automation &amp; engineering roles
            </span>
            <span suppressHydrationWarning>Bengaluru · {time ?? '--:--:--'} IST</span>
            <button type="button" className="ft-top-btn ft-top" onClick={() => smoothScrollTo(0)} data-cursor="Top">
              <Roll>Back to top</Roll> ↑
            </button>
          </div>
        </motion.div>
        <SkillPit hostRef={fixedRef} wordRef={wordRef} progress={scrollYProgress} />
        <motion.div className="ft-shade" style={{ opacity: shade }} aria-hidden="true" />
      </div>
    </footer>
  )
}
