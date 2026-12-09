'use client'

import { useEffect, useRef } from 'react'
import { motion, useMotionValue, useScroll, useTransform, type MotionValue } from 'framer-motion'

/* Scroll-scrubbed statement: the block pins to the screen and each word
   lights up as you scroll, so the reader's own scrolling "reads" it. */

const TEXT =
  'I spent months *recruiting* and saw where people lose their *hours*. Now I build the *AI agents* and workflows that hand those hours *back*. Engineer by degree, HR by MBA, *automation* by choice.'

const WORDS = TEXT.split(' ').map(w => ({ text: w.replace(/\*/g, ''), hot: w.includes('*') }))

function Word({ text, hot, i, n, progress }: { text: string; hot: boolean; i: number; n: number; progress: MotionValue<number> }) {
  const a = i / n
  const b = (i + 1.6) / n
  // Words not reached yet are fully hidden; each one rises in and sharpens as you scroll to it.
  const opacity = useTransform(progress, [a * 0.85, b * 0.85], [0, 1])
  const y = useTransform(progress, [a * 0.85, b * 0.85], [14, 0])
  const filter = useTransform(progress, [a * 0.85, b * 0.85], ['blur(6px)', 'blur(0px)'])
  return (
    <motion.span className={`mn-w${hot ? ' is-hot' : ''}`} style={{ opacity, y, filter }}>
      {text}
    </motion.span>
  )
}

export default function Manifesto() {
  const ref = useRef<HTMLElement>(null)
  const { scrollY } = useScroll()
  const progress = useMotionValue(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      progress.set(1)
      return
    }
    const measure = () => {
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const span = Math.max(1, r.height - window.innerHeight)
      progress.set(Math.max(0, Math.min(1, -r.top / span)))
    }
    measure()
    const unsub = scrollY.on('change', measure)
    window.addEventListener('resize', measure)
    return () => {
      unsub()
      window.removeEventListener('resize', measure)
    }
  }, [scrollY, progress])

  const bar = useTransform(progress, [0, 1], ['0%', '100%'])

  return (
    <section ref={ref} className="mn" aria-label="What I do, in one paragraph">
      <div className="mn-pin">
        <span className="mn-kicker font-mono">
          <i /> the short version
        </span>
        <p className="mn-text font-fraunces" aria-label={WORDS.map(w => w.text).join(' ')}>
          {WORDS.map((w, i) => (
            <Word key={i} text={w.text} hot={w.hot} i={i} n={WORDS.length} progress={progress} />
          ))}
        </p>
        <span className="mn-bar" aria-hidden="true">
          <motion.i style={{ width: bar }} />
        </span>
      </div>
    </section>
  )
}
