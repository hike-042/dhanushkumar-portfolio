'use client'

import { useEffect, useRef, useState } from 'react'
import { Renderer, Program, Mesh, Triangle, Texture } from 'ogl'

/* A WebGL layer drawn over an <img>. Hovering sends a ripple out from the
   pointer, bulges the picture toward it and splits the colour slightly;
   scrolling bends the picture with the scroll speed. The plain <img> stays
   underneath, so with no WebGL (or reduced motion) nothing is lost. */

const vertex = /* glsl */ `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`

const fragment = /* glsl */ `
precision highp float;
uniform sampler2D tMap;
uniform vec2 uRes;
uniform vec2 uImg;
uniform vec2 uMouse;
uniform float uHover;
uniform float uTime;
uniform float uVel;
uniform float uPosY;
varying vec2 vUv;

vec2 cover(vec2 uv) {
  float rs = uRes.x / uRes.y;
  float ri = uImg.x / uImg.y;
  vec2 s = rs < ri ? vec2(rs / ri, 1.0) : vec2(1.0, ri / rs);
  vec2 o = vec2(0.5, rs < ri ? 0.5 : uPosY);
  return (uv - o) * s + o;
}

void main() {
  vec2 uv = vUv;

  // Scroll: bend the picture like a sheet being pulled.
  uv.y += sin(uv.x * 3.14159) * uVel * 0.05;

  // Hover: ripple rings from the pointer plus a soft lens toward it.
  vec2 d = uv - uMouse;
  vec2 da = d * vec2(uRes.x / uRes.y, 1.0);
  float dist = length(da);
  vec2 dir = dist > 0.0001 ? d / max(length(d), 0.0001) : vec2(0.0);
  float wave = sin(dist * 34.0 - uTime * 6.0) * exp(-dist * 6.0);
  uv += dir * wave * 0.012 * uHover;
  uv -= d * (1.0 - smoothstep(0.0, 0.42, dist)) * 0.1 * uHover;

  // Colour split grows with hover and speed.
  float shift = 0.0025 * uHover + abs(uVel) * 0.012;
  vec2 sdir = length(dir) > 0.0 ? dir : vec2(0.0, 1.0);
  float r = texture2D(tMap, cover(uv + sdir * shift)).r;
  vec4 g = texture2D(tMap, cover(uv));
  float b = texture2D(tMap, cover(uv - sdir * shift)).b;

  gl_FragColor = vec4(r, g.g, b, 1.0);
}
`

export default function LiquidImage({ src, posY = 0.5, className = '' }: { src: string; posY?: number; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const host = canvas?.parentElement
    if (!canvas || !host) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let renderer: Renderer
    try {
      renderer = new Renderer({ canvas, dpr: Math.min(window.devicePixelRatio || 1, 2), alpha: false, antialias: false })
    } catch {
      return
    }
    const gl = renderer.gl
    const texture = new Texture(gl, { generateMipmaps: false })
    const program = new Program(gl, {
      vertex,
      fragment,
      uniforms: {
        tMap: { value: texture },
        uRes: { value: [1, 1] },
        uImg: { value: [1, 1] },
        uMouse: { value: [0.5, 0.5] },
        uHover: { value: 0 },
        uTime: { value: 0 },
        uVel: { value: 0 },
        uPosY: { value: 1 - posY },
      },
    })
    const mesh = new Mesh(gl, { geometry: new Triangle(gl), program })

    let disposed = false
    let loaded = false
    let dirty = true
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      if (disposed) return
      texture.image = img
      program.uniforms.uImg.value = [img.naturalWidth, img.naturalHeight]
      loaded = true
      dirty = true
    }
    img.src = src

    const resize = () => {
      const r = host.getBoundingClientRect()
      const w = host.offsetWidth || r.width
      const h = host.offsetHeight || r.height
      renderer.setSize(Math.max(1, w), Math.max(1, h))
      program.uniforms.uRes.value = [Math.max(1, w), Math.max(1, h)]
      dirty = true
    }
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    resize()

    // Pointer
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }
    let hoverTarget = 0
    const setFrom = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      mouse.tx = (e.clientX - r.left) / r.width
      mouse.ty = 1 - (e.clientY - r.top) / r.height
    }
    const onEnter = (e: PointerEvent) => {
      setFrom(e)
      mouse.x = mouse.tx
      mouse.y = mouse.ty
      hoverTarget = 1
    }
    const onMove = (e: PointerEvent) => {
      setFrom(e)
      hoverTarget = 1
    }
    const onLeave = () => {
      hoverTarget = 0
    }
    host.addEventListener('pointerenter', onEnter)
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)
    host.addEventListener('pointercancel', onLeave)
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') onLeave()
    }
    host.addEventListener('pointerup', onUp)

    // Visibility
    let visible = true
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting))
    io.observe(host)

    let lastY = window.scrollY
    let vel = 0
    let hover = 0
    let raf = 0
    let shown = false
    const start = performance.now()

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!visible || !loaded) return

      const y = window.scrollY
      const raw = Math.max(-1, Math.min(1, (y - lastY) / 60))
      lastY = y
      vel += (raw - vel) * 0.12
      hover += (hoverTarget - hover) * 0.08
      mouse.x += (mouse.tx - mouse.x) * 0.15
      mouse.y += (mouse.ty - mouse.y) * 0.15

      const active = hover > 0.002 || Math.abs(vel) > 0.002
      if (!active && !dirty) return
      dirty = false

      const u = program.uniforms
      u.uHover.value = hover
      u.uVel.value = vel
      u.uMouse.value = [mouse.x, mouse.y]
      u.uTime.value = (now - start) / 1000
      renderer.render({ scene: mesh })
      if (!shown) {
        shown = true
        setReady(true)
      }
    }
    raf = requestAnimationFrame(loop)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      host.removeEventListener('pointerenter', onEnter)
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      host.removeEventListener('pointercancel', onLeave)
      host.removeEventListener('pointerup', onUp)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [src, posY])

  return <canvas ref={canvasRef} className={`liquid${ready ? ' is-ready' : ''} ${className}`} aria-hidden="true" />
}
