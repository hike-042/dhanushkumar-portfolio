'use client'

import { useSyncExternalStore } from 'react'

/**
 * Site-wide "pause motion" switch (WCAG 2.2.2 Pause, Stop, Hide).
 *
 * State lives on <html class="motion-paused"> so CSS can pause every keyframe
 * animation, and is persisted in localStorage. The head script in layout.tsx
 * applies it before first paint. JS-driven loops read it with useMotionPaused().
 */

const KEY = 'arco-motion'
const EVENT = 'arco:motion'

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  return () => window.removeEventListener(EVENT, cb)
}

function getSnapshot() {
  return document.documentElement.classList.contains('motion-paused')
}

export function useMotionPaused() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

export function setMotionPaused(paused: boolean) {
  document.documentElement.classList.toggle('motion-paused', paused)
  try {
    localStorage.setItem(KEY, paused ? 'paused' : 'on')
  } catch {}
  window.dispatchEvent(new Event(EVENT))
}

export default function MotionPauseToggle() {
  const paused = useMotionPaused()

  return (
    <button
      type="button"
      className="motion-toggle glass"
      aria-pressed={paused}
      onClick={() => setMotionPaused(!paused)}
      title={paused ? 'Play animations' : 'Pause animations'}
    >
      <span aria-hidden="true" className="motion-toggle-icon">
        {paused ? (
          <svg width="12" height="12" viewBox="0 0 12 12"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor" /></svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 12 12"><rect x="2" y="1.5" width="3" height="9" rx="1" fill="currentColor" /><rect x="7" y="1.5" width="3" height="9" rx="1" fill="currentColor" /></svg>
        )}
      </span>
      <span>{paused ? 'Play motion' : 'Pause motion'}</span>
    </button>
  )
}
