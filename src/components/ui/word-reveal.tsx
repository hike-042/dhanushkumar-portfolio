'use client'

import { useRef } from 'react'
import { usePressure } from './use-pressure'
import { motion, useScroll, useTransform, useReducedMotionConfig, type MotionValue } from 'framer-motion'

interface Props {
  text: string          // use \n for line breaks
  /** kept for older call sites; the reveal now follows scroll, not time */
  delay?: number
  className?: string
  style?: React.CSSProperties
  stagger?: number
  /** split into letters whose weight follows the cursor (variable font) */
  pressure?: boolean
}

/**
 * Scroll-linked line reveal: each line rises out of its own mask as the
 * heading moves up the viewport, one line after another, and runs backwards
 * when you scroll back. Reduced motion (OS setting or the site's pause
 * control) shows the heading as plain text.
 */
export default function WordReveal({ text, className, style, pressure = false }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  usePressure(ref, pressure)
  const reduced = useReducedMotionConfig()
  const lines = text.split('\n').filter(l => l.trim().length > 0)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.98', 'start 0.6'] })

  return (
    <span ref={ref} className={className} style={{ display: 'block', ...style }}>
      {/* screen readers get the sentence once, not line fragments */}
      <span className="sr-only">{lines.join(' ')}</span>
      <span aria-hidden="true" style={{ display: 'block' }}>
        {lines.map((line, i) => (
          <Line key={i} line={line} index={i} count={lines.length} progress={scrollYProgress} still={!!reduced} pressure={pressure} />
        ))}
      </span>
    </span>
  )
}

// Same markup on server and client either way (no hydration mismatch); `still` just drops the motion.
function Line({ line, index, count, progress, still, pressure }: { line: string; index: number; count: number; progress: MotionValue<number>; still: boolean; pressure: boolean }) {
  // Lines overlap: each one takes 70% of the range, starting a little after the previous.
  const span = 0.7
  const start = count > 1 ? (index / (count - 1)) * (1 - span) : 0
  const range = [start, start + span]
  const y = useTransform(progress, range, ['105%', '0%'])
  const rotate = useTransform(progress, range, [4, 0])
  const opacity = useTransform(progress, [start, start + span * 0.6], [0, 1])

  return (
    <span className="line-mask">
      <motion.span style={still ? { display: 'inline-block' } : { display: 'inline-block', y, rotate, opacity, transformOrigin: '0% 100%' }}>
        {pressure
          ? Array.from(line).map((ch, i) => (
              <span key={i} className="pr-l">
                {ch === ' ' ? '\u00a0' : ch}
              </span>
            ))
          : line}
      </motion.span>
    </span>
  )
}
