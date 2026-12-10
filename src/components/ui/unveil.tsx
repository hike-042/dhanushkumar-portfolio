'use client'

import { useEffect } from 'react'

/* Image unveil: anything marked data-unveil starts clipped shut and wipes
   open from the bottom as it scrolls in, while its picture settles from a
   slight zoom. If the agent-build reveal still hides the block, it waits
   for that block to be built first so the wipe is actually seen. */
export default function Unveil() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const root = document.documentElement
    root.classList.add('can-unveil')
    const open = (el: Element) => {
      el.classList.add('is-unveiled')
      // Once open, drop the clip entirely so shadows and hover lifts aren't cut off.
      const done = (e: Event) => {
        if ((e as TransitionEvent).propertyName !== 'clip-path' || e.target !== el) return
        el.classList.add('is-settled')
        el.removeEventListener('transitionend', done)
      }
      el.addEventListener('transitionend', done)
    }
    // A block clipped shut by its own clip-path counts as invisible to
    // IntersectionObserver, so watch its parent and open the children.
    const kids = new Map<Element, Element[]>()
    const io = new IntersectionObserver(
      entries => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          io.unobserve(e.target)
          for (const el of kids.get(e.target) ?? []) {
            const pending = el.closest('[data-agent]:not([data-built])')
            if (pending) pending.addEventListener('agent-built', () => window.setTimeout(() => open(el), 120), { once: true })
            else open(el)
          }
          kids.delete(e.target)
        }
      },
      { threshold: 0, rootMargin: '0px 0px -15% 0px' },
    )
    const hl = new IntersectionObserver(
      entries => entries.forEach(e => {
        if (!e.isIntersecting) return
        hl.unobserve(e.target)
        const pending = e.target.closest('[data-agent]:not([data-built])')
        const lit = () => window.setTimeout(() => e.target.classList.add('is-lit'), 250)
        if (pending) pending.addEventListener('agent-built', lit, { once: true })
        else lit()
      }),
      { rootMargin: '0px 0px -20% 0px' },
    )
    const watch = () => {
      queued = false
      // Highlighter phrases: the marker swipes across once the phrase is on screen.
      document.querySelectorAll<HTMLElement>('.hl:not([data-unveil-seen])').forEach(el => {
        el.setAttribute('data-unveil-seen', '')
        hl.observe(el)
      })
      document.querySelectorAll<HTMLElement>('[data-unveil]:not([data-unveil-seen])').forEach(el => {
        el.setAttribute('data-unveil-seen', '')
        const parent = el.parentElement ?? el
        kids.set(parent, [...(kids.get(parent) ?? []), el])
        io.observe(parent)
      })
    }
    let queued = false
    watch()
    // Sections mount content later (tabs, lazy blocks): pick those up too, at most once a frame.
    const mo = new MutationObserver(() => {
      if (queued) return
      queued = true
      requestAnimationFrame(watch)
    })
    mo.observe(document.body, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      hl.disconnect()
      mo.disconnect()
      root.classList.remove('can-unveil')
    }
  }, [])
  return null
}
