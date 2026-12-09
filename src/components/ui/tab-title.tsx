'use client'

import { useEffect } from 'react'

/* When the visitor switches tabs, the tab title calls them back; it
   restores itself as soon as they return. */
export default function TabTitle() {
  useEffect(() => {
    let original = document.title
    const onVis = () => {
      if (document.hidden) {
        original = document.title
        document.title = '👋 Your workflows miss you · Dhanush'
      } else {
        document.title = original
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])
  return null
}
