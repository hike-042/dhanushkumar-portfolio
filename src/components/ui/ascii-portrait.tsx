'use client'

import { useEffect, useRef } from 'react'
import { useMotionPaused } from './motion-pause'

/**
 * Renders the portrait as ASCII on a canvas laid over the photo.
 *
 * 1. Decode: when an agent ships the portrait during the agent build,
 *    characters scramble and settle into the face, then dissolve into the photo.
 * 2. X-ray: on a fine pointer, a spotlight around the cursor shows the ASCII
 *    "machine view" of the photo underneath.
 *
 * Skipped entirely with prefers-reduced-motion or when motion is paused.
 */

const RAMP = ' .,:;-=+*cxo#%@'
const NOISE = '01<>/{}[]=+*#'
const CELL_W = 6
const CELL_H = 10
const DECODE_MS = 1100

interface Grid {
  cols: number
  rows: number
  lum: Float32Array
}

function buildGrid(img: HTMLImageElement, w: number, h: number, posY: number): Grid {
  const cols = Math.max(8, Math.floor(w / CELL_W))
  const rows = Math.max(8, Math.floor(h / CELL_H))
  const off = document.createElement('canvas')
  off.width = cols
  off.height = rows
  const ctx = off.getContext('2d', { willReadFrequently: true })!
  // object-fit: cover, with the same vertical focus as the <Image>.
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const sw = w / scale
  const sh = h / scale
  const sx = (img.naturalWidth - sw) / 2
  const sy = (img.naturalHeight - sh) * posY
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows)
  const data = ctx.getImageData(0, 0, cols, rows).data
  const lum = new Float32Array(cols * rows)
  for (let i = 0; i < cols * rows; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2]
    lum[i] = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
  }
  // Stretch contrast between the 4th and 96th percentile so dark photos still read.
  const sorted = Float32Array.from(lum).sort()
  const lo = sorted[Math.floor(sorted.length * 0.04)]
  const hi = sorted[Math.floor(sorted.length * 0.96)]
  const span = Math.max(0.05, hi - lo)
  for (let i = 0; i < lum.length; i++) {
    lum[i] = Math.pow(Math.min(1, Math.max(0, (lum[i] - lo) / span)), 0.85)
  }
  return { cols, rows, lum }
}

export default function AsciiPortrait({ src, posY = 0.2 }: { src: string; posY?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const paused = useMotionPaused()
  const pausedRef = useRef(paused)

  useEffect(() => {
    pausedRef.current = paused
    if (paused) canvasRef.current?.classList.remove('is-decoding', 'is-xray')
  }, [paused])

  useEffect(() => {
    const canvas = canvasRef.current
    const frame = canvas?.parentElement
    if (!canvas || !frame) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const ctx = canvas.getContext('2d')!
    const host = frame.closest<HTMLElement>('[data-agent]') ?? frame
    let grid: Grid | null = null
    let raf = 0
    let running = false
    let cssW = 0
    let cssH = 0
    const timers: number[] = []

    const accent = () =>
      getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#3dba7e'

    function size() {
      const r = frame!.getBoundingClientRect()
      cssW = r.width
      cssH = r.height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas!.width = Math.round(cssW * dpr)
      canvas!.height = Math.round(cssH * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    function draw(progress: number, reveal?: Float32Array) {
      if (!grid) return
      const { cols, rows, lum } = grid
      ctx.fillStyle = '#070908'
      ctx.fillRect(0, 0, cssW, cssH)
      ctx.font = `500 ${CELL_H - 1}px ui-monospace, SFMono-Regular, Menlo, monospace`
      ctx.textBaseline = 'top'
      ctx.fillStyle = accent()
      const ox = (cssW - cols * CELL_W) / 2
      const oy = (cssH - rows * CELL_H) / 2
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          const l = lum[i]
          const settled = !reveal || progress >= reveal[i]
          let ch: string
          if (settled) {
            ch = RAMP[Math.min(RAMP.length - 1, Math.floor(l * RAMP.length))]
            ctx.globalAlpha = 0.35 + l * 0.65
          } else {
            ch = NOISE[(Math.random() * NOISE.length) | 0]
            ctx.globalAlpha = 0.18
          }
          if (ch !== ' ') ctx.fillText(ch, ox + x * CELL_W, oy + y * CELL_H)
        }
      }
      ctx.globalAlpha = 1
    }

    function decode() {
      if (running || pausedRef.current || !grid) return
      running = true
      const n = grid.cols * grid.rows
      const reveal = new Float32Array(n)
      // Settle roughly top-to-bottom with jitter, like a scan resolving.
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / grid.cols) / grid.rows
        reveal[i] = Math.min(1, row * 0.7 + Math.random() * 0.3)
      }
      canvas!.classList.add('is-decoding')
      const start = performance.now()
      const tick = (now: number) => {
        const p = (now - start) / DECODE_MS
        draw(p, reveal)
        if (p < 1.05) raf = requestAnimationFrame(tick)
        else
          timers.push(
            window.setTimeout(() => {
              canvas!.classList.remove('is-decoding')
              running = false
            }, 260),
          )
      }
      raf = requestAnimationFrame(tick)
    }

    // The decode is part of the agent build: it plays when an agent ships the portrait.
    const onBuilt = () => decode()
    host.addEventListener('agent-built', onBuilt)

    // X-ray spotlight on fine pointers.
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const onMove = (e: PointerEvent) => {
      if (pausedRef.current || canvas!.classList.contains('is-decoding')) return
      const r = frame!.getBoundingClientRect()
      canvas!.style.setProperty('--mx', `${e.clientX - r.left}px`)
      canvas!.style.setProperty('--my', `${e.clientY - r.top}px`)
      if (!canvas!.classList.contains('is-xray')) {
        draw(1)
        canvas!.classList.add('is-xray')
      }
    }
    const onLeave = () => canvas!.classList.remove('is-xray')
    if (fine) {
      frame.addEventListener('pointermove', onMove)
      frame.addEventListener('pointerleave', onLeave)
    }

    const img = new Image()
    img.src = src
    img.onload = () => {
      size()
      grid = buildGrid(img, cssW, cssH, posY)
    }

    const onResize = () => {
      if (!grid) return
      size()
      grid = buildGrid(img, cssW, cssH, posY)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(raf)
      timers.forEach(t => window.clearTimeout(t))
      host.removeEventListener('agent-built', onBuilt)
      frame.removeEventListener('pointermove', onMove)
      frame.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('resize', onResize)
    }
  }, [src, posY])

  return <canvas ref={canvasRef} className="ascii-portrait" aria-hidden="true" />
}
