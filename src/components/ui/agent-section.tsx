'use client'

import { useRef } from 'react'
import AgentBuild from './agent-build'
import BigWord from './big-word'

/**
 * A page section that the agent crew assembles as it scrolls into view.
 * Mark the pieces to build with data-agent="<label>" (and optionally
 * data-agent-order) anywhere inside.
 */
export default function AgentSection({
  id,
  className = '',
  style,
  children,
  word,
}: {
  id: string
  /** huge outlined word that slides behind the section heading */
  word?: string
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  return (
    <section ref={ref} id={id} className={`site-section agent-section ${className}`.trim()} style={style}>
      {word && <BigWord text={word} />}
      {children}
      <AgentBuild containerRef={ref} />
    </section>
  )
}
