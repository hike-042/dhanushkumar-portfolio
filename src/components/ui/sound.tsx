'use client'

import { useEffect, useRef, useState } from 'react'

const KEY = 'dk-sound'

/* Sound design: soft synthesized UI sounds (a tick when the mouse lands on a
   link or button, a "tok" on click, a sweep on the theme switch). No audio
   files; Web Audio makes them. Off by default, remembered once switched on. */
export default function SoundToggle() {
  const [on, setOn] = useState(false)
  const ctxRef = useRef<AudioContext | null>(null)
  const onRef = useRef(false)

  useEffect(() => {
    if (localStorage.getItem(KEY) === 'on') {
      onRef.current = true
      requestAnimationFrame(() => setOn(true))
    }
  }, [])

  useEffect(() => {
    const ctx = () => {
      if (!ctxRef.current) {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!AC) return null
        ctxRef.current = new AC()
      }
      if (ctxRef.current.state === 'suspended') void ctxRef.current.resume()
      return ctxRef.current
    }
    const blip = (freq: number, to: number, dur: number, vol: number, type: OscillatorType = 'sine') => {
      const c = ctx()
      if (!c) return
      const t = c.currentTime
      const o = c.createOscillator()
      const g = c.createGain()
      o.type = type
      o.frequency.setValueAtTime(freq, t)
      o.frequency.exponentialRampToValueAtTime(to, t + dur)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(vol, t + 0.006)
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      o.connect(g).connect(c.destination)
      o.start(t)
      o.stop(t + dur + 0.02)
    }
    let lastTick = 0
    let lastEl: Element | null = null
    const over = (e: PointerEvent) => {
      if (!onRef.current || e.pointerType !== 'mouse') return
      const el = (e.target as Element | null)?.closest('a, button, [role="tab"], .pit-pill')
      if (!el || el === lastEl) return
      lastEl = el
      const now = performance.now()
      if (now - lastTick < 45) return
      lastTick = now
      blip(2100, 1500, 0.04, 0.025)
    }
    const out = (e: PointerEvent) => {
      if (lastEl && !(e.relatedTarget instanceof Node && lastEl.contains(e.relatedTarget))) lastEl = null
    }
    const down = (e: PointerEvent) => {
      if (!onRef.current) return
      const el = (e.target as Element | null)?.closest('a, button, [role="tab"], label, .pit-pill, .fd-card')
      if (!el) return
      if (el.closest('.day-night-toggle')) blip(260, 900, 0.32, 0.05, 'triangle')
      else blip(720, 300, 0.07, 0.06, 'triangle')
    }
    document.addEventListener('pointerover', over, { passive: true, capture: true })
    document.addEventListener('pointerout', out, { passive: true, capture: true })
    document.addEventListener('pointerdown', down, { passive: true, capture: true })
    return () => {
      document.removeEventListener('pointerover', over, { capture: true })
      document.removeEventListener('pointerout', out, { capture: true })
      document.removeEventListener('pointerdown', down, { capture: true })
    }
  }, [])

  const toggle = () => {
    const next = !on
    onRef.current = next
    setOn(next)
    localStorage.setItem(KEY, next ? 'on' : 'off')
  }

  return (
    <button type="button" className={`snd${on ? ' is-on' : ''}`} onClick={toggle} aria-pressed={on} aria-label={on ? 'Sound on: switch off' : 'Sound off: switch on'} data-cursor={on ? 'Mute' : 'Sound'}>
      <span className="snd-bars" aria-hidden="true">
        <i /><i /><i /><i />
      </span>
      <span className="snd-txt font-mono" aria-hidden="true">{on ? 'on' : 'off'}</span>
    </button>
  )
}
