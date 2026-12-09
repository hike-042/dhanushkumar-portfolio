'use client'

import { useRef, useState, useEffect } from 'react'
import { motion, useMotionValue, useSpring, useScroll, useTransform, AnimatePresence } from 'framer-motion'
import Image from 'next/image'
import TextScramble from './ui/text-scramble'
import AnimatedCTA from './ui/animated-cta'
import useDeviceProfile from './ui/use-device-profile'
import AgentBuild from './ui/agent-build'
import AsciiPortrait from './ui/ascii-portrait'
import { useMotionPaused } from './ui/motion-pause'

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1]

const ROLES = [
  'AI Automation Engineer',
  'Workflow & AI Agent Builder',
  'Tech + HR Bridge Builder',
  'Data-Informed Problem Solver',
  'Recruiter-turned-Automator',
]

function MagneticButton({ children, style, href }: { children: React.ReactNode; style?: React.CSSProperties; href: string }) {
  const ref = useRef<HTMLAnchorElement>(null)
  const x = useSpring(useMotionValue(0), { stiffness: 200, damping: 15 })
  const y = useSpring(useMotionValue(0), { stiffness: 200, damping: 15 })

  function onMove(e: React.MouseEvent<HTMLAnchorElement>) {
    const el = ref.current
    if (!el) return
    const { left, top, width, height } = el.getBoundingClientRect()
    x.set((e.clientX - left - width / 2) * 0.35)
    y.set((e.clientY - top - height / 2) * 0.35)
  }

  function onLeave() {
    x.set(0)
    y.set(0)
  }

  return (
    <motion.a
      ref={ref}
      href={href}
      style={{ ...style, x, y, display: 'inline-block', textDecoration: 'none' }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      {children}
    </motion.a>
  )
}

const page = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.05 } },
}

const block = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease } },
}

const imgVariant = {
  hidden: { clipPath: 'inset(100% 0% 0% 0% round 28px)', scale: 1.04 },
  show: { clipPath: 'inset(0% 0% 0% 0% round 28px)', scale: 1, transition: { duration: 1.05, ease, delay: 0.2 } },
}

export default function Hero() {
  const { isMobile, isTablet, isTouch, prefersReducedMotion } = useDeviceProfile()
  const sectionRef = useRef<HTMLElement>(null)
  const [roleIdx, setRoleIdx] = useState(0)
  const disableHeavyMotion = isMobile || prefersReducedMotion
  const disableMouseParallax = isTouch || isTablet || disableHeavyMotion

  const motionPaused = useMotionPaused()
  useEffect(() => {
    if (motionPaused) return
    const t = setInterval(() => setRoleIdx(i => (i + 1) % ROLES.length), 2800)
    return () => clearInterval(t)
  }, [motionPaused])

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })

  const imgY = useSpring(useTransform(scrollYProgress, [0, 1], [0, 80]), { stiffness: 80, damping: 25 })
  const textY = useSpring(useTransform(scrollYProgress, [0, 1], [0, -40]), { stiffness: 80, damping: 25 })
  const opacity = useTransform(scrollYProgress, [0.35, 0.85], [1, 0])

  const blob1Y = useTransform(scrollYProgress, [0, 1], [0, -130])
  const blob2Y = useTransform(scrollYProgress, [0, 1], [0, -70])
  const blob3Y = useTransform(scrollYProgress, [0, 1], [0, -180])

  const rawMX = useMotionValue(0.5)
  const rawMY = useMotionValue(0.5)
  const mX = useSpring(rawMX, { stiffness: 40, damping: 18 })
  const mY = useSpring(rawMY, { stiffness: 40, damping: 18 })

  const b1mx = useTransform(mX, [0, 1], [22, -22])
  const b1my = useTransform(mY, [0, 1], [14, -14])
  const b2mx = useTransform(mX, [0, 1], [-28, 28])
  const b2my = useTransform(mY, [0, 1], [-18, 18])
  const b3mx = useTransform(mX, [0, 1], [-14, 14])
  const b3my = useTransform(mY, [0, 1], [-10, 10])

  const blob1CY = useTransform(() => blob1Y.get() + b1my.get())
  const blob2CY = useTransform(() => blob2Y.get() + b2my.get())
  const blob3CY = useTransform(() => blob3Y.get() + b3my.get())

  function onMouseMove(e: React.MouseEvent<HTMLElement>) {
    const el = sectionRef.current
    if (!el) return
    const { left, top, width, height } = el.getBoundingClientRect()
    rawMX.set((e.clientX - left) / width)
    rawMY.set((e.clientY - top) / height)
  }

  function onMouseLeave() {
    rawMX.set(0.5)
    rawMY.set(0.5)
  }

  return (
    <section
      ref={sectionRef}
      id="hero"
      onMouseMove={disableMouseParallax ? undefined : onMouseMove}
      onMouseLeave={disableMouseParallax ? undefined : onMouseLeave}
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        padding: 'clamp(88px, 14vh, 140px) clamp(20px, 5vw, 72px) clamp(60px, 8vh, 96px)',
        background: 'var(--bg)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {!disableHeavyMotion && <motion.div style={{ position: 'absolute', top: '-10%', right: '-8%', width: 560, height: 560, borderRadius: '50%', background: 'radial-gradient(circle, rgba(var(--accent-rgb), 0.22) 0%, transparent 70%)', filter: 'blur(72px)', pointerEvents: 'none', zIndex: 0, x: b2mx, y: blob2CY, willChange: 'transform' }} />}
      {!disableHeavyMotion && <motion.div style={{ position: 'absolute', bottom: '0%', left: '-12%', width: 420, height: 420, borderRadius: '50%', background: 'radial-gradient(circle, rgba(var(--accent-rgb), 0.16) 0%, transparent 65%)', filter: 'blur(90px)', pointerEvents: 'none', zIndex: 0, x: b1mx, y: blob1CY, willChange: 'transform' }} />}
      {!disableHeavyMotion && <motion.div style={{ position: 'absolute', top: '35%', left: '40%', width: 260, height: 260, borderRadius: '50%', background: 'radial-gradient(circle, rgba(var(--accent-rgb), 0.12) 0%, transparent 60%)', filter: 'blur(60px)', pointerEvents: 'none', zIndex: 0, x: b3mx, y: blob3CY, willChange: 'transform' }} />}

      <motion.div
        variants={page}
        initial="hidden"
        animate="show"
        className="hero-grid"
        style={{ maxWidth: 1200, margin: '0 auto', width: '100%', opacity, position: 'relative', zIndex: 1 }}
      >
        {/* ── LEFT: identity + pitch ── */}
        <motion.div className="hero-copy" style={{ minWidth: 0, y: textY, willChange: 'transform' }}>
          <motion.div variants={block} className="hero-badge" data-agent="span.status" data-agent-order="1">
            <span className="badge-flow" aria-hidden="true">
              <i className="badge-node is-human" />
              <i className="badge-node is-ai" />
              <i className="badge-node is-human" />
              <i className="badge-packet" />
            </span>
            <span className="badge-text">
              <span className="badge-k">now</span>
              <span className="badge-v">building AI workflows</span>
              <span className="badge-at">@ <span className="hero-badge-org">Netconnect Global</span><span className="hero-badge-short">NCG</span></span>
            </span>
          </motion.div>

          <motion.h1 variants={block} className="font-fraunces hero-name" data-agent="h1.hero-name" data-agent-order="2">
            <TextScramble text="Dhanush" delay={300} duration={1000} />
            <br />
            <TextScramble text="Kumar R" delay={600} duration={1000} className="gradient-text" style={{ fontStyle: 'italic' }} />
          </motion.h1>

          <motion.p variants={block} className="font-fraunces" data-agent="p.alias" data-agent-order="4" style={{ fontSize: 'clamp(1rem, 2vw, 1.15rem)', fontWeight: 300, color: 'var(--text-2)', fontStyle: 'italic', marginBottom: 18 }}>
            aka Arco · Engineer by degree, people person by choice
          </motion.p>

          <motion.div variants={block} className="hero-role" data-agent="span.role-ticker" data-agent-order="6" style={{ height: 28, overflow: 'hidden', marginBottom: 26, position: 'relative', display: 'flex' }}>
            <AnimatePresence mode="wait">
              <motion.span
                key={roleIdx}
                initial={{ y: 22, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -22, opacity: 0 }}
                transition={{ duration: 0.38, ease }}
                className="font-mono"
                style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '.86rem', fontWeight: 500, color: 'var(--accent)', letterSpacing: '.01em', whiteSpace: 'nowrap' }}
              >
                <span style={{ opacity: 0.6 }}>&gt;</span>
                {ROLES[roleIdx]}
                <span className="typewriter-cursor" />
              </motion.span>
            </AnimatePresence>
          </motion.div>

          <motion.div variants={block} data-agent="p.pitch" data-agent-order="7" style={{ maxWidth: 560, marginBottom: 34 }}>
            <p style={{ fontSize: 'clamp(1.05rem, 1.6vw, 1.2rem)', fontWeight: 500, color: 'var(--text)', lineHeight: 1.5, marginBottom: 12 }}>
              I build AI automations for work that is really about people.
            </p>
            <p style={{ fontSize: '1rem', fontWeight: 300, color: 'var(--text-2)', lineHeight: 1.8 }}>
              A BE in Computer Science and an MBA in HR. I&apos;ve sourced and screened candidates, run placement outreach and coordinated hiring, and now I design the workflows and AI agents that take the repetitive parts off people&apos;s plates. I speak both engineer and HR, and I build for both.
            </p>
          </motion.div>

          <motion.div variants={block} className="hero-cta-row" data-agent="nav.cta-row" data-agent-order="9" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 40 }}>
            <MagneticButton href="#automation" style={{ padding: '15px 30px', background: 'var(--accent)', color: '#fff', borderRadius: 999, fontSize: '.95rem', fontWeight: 500, letterSpacing: '.02em' }}>
              See How I Build
            </MagneticButton>
            <AnimatedCTA href="#contact">Get in Touch</AnimatedCTA>
          </motion.div>

          <motion.div variants={block} data-agent="ul.socials" data-agent-order="10" style={{ width: 'fit-content' }}>
            <ul className="social-icons">
              <li className="icon-content">
                <a href="https://www.linkedin.com/in/dhanush-kumar-97a6b5182/" data-social="linkedin" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                  <span className="filled" />
                  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
                </a>
                <span className="tooltip">LinkedIn</span>
              </li>
              <li className="icon-content">
                <a href="https://github.com/hike-042" data-social="github" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                  <span className="filled" />
                  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" /></svg>
                </a>
                <span className="tooltip">GitHub</span>
              </li>
              <li className="icon-content">
                <a href="mailto:official.dhanushkumar.r@gmail.com" data-social="gmail" aria-label="Email">
                  <span className="filled" />
                  <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M24 5.457v13.909c0 .904-.732 1.636-1.636 1.636h-3.819V11.73L12 16.64l-6.545-4.91v9.273H1.636A1.636 1.636 0 0 1 0 19.366V5.457c0-2.023 2.309-3.178 3.927-1.964L5.455 4.64 12 9.548l6.545-4.91 1.528-1.145C21.69 2.28 24 3.434 24 5.457z" /></svg>
                </a>
                <span className="tooltip">Email</span>
              </li>
            </ul>
          </motion.div>
        </motion.div>

        {/* ── RIGHT: portrait card ── */}
        <motion.div variants={block} className="hero-visual" style={{ y: imgY, willChange: 'transform' }}>
          <motion.div variants={imgVariant} className="hero-portrait" data-agent="img.portrait" data-agent-order="3">
            <Image src="/profile-full.jpg" alt="Dhanush Kumar R" fill sizes="(max-width: 900px) 70vw, 380px" style={{ objectFit: 'cover', objectPosition: 'center 20%' }} priority />
            <AsciiPortrait src="/profile-full.jpg" posY={0.2} />
            <div className="hero-portrait-shade" />
            <blockquote className="font-fraunces hero-portrait-quote">
              &ldquo;Everyone is exceptional in their own way. They just need the right opportunity to write their story.&rdquo;
            </blockquote>
          </motion.div>

          <motion.div
            className="hero-chip hero-chip--top glass" data-agent="aside.chip-ai" data-agent-order="5"
            animate={disableHeavyMotion ? undefined : { y: [0, -8, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span className="font-mono" style={{ color: 'var(--accent)' }}>⚡ workflow.run()</span>
            <span style={{ color: 'var(--text-2)' }}>AI agents · automations</span>
          </motion.div>

          <motion.div
            className="hero-chip hero-chip--bottom glass" data-agent="aside.chip-hr" data-agent-order="8"
            animate={disableHeavyMotion ? undefined : { y: [0, 8, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
          >
            <span style={{ fontSize: '1.1rem' }}>🤝</span>
            <span>
              <strong style={{ display: 'block', color: 'var(--text)', fontWeight: 500 }}>Tech × HR</strong>
              <span style={{ color: 'var(--text-2)' }}>BE CSE + MBA HR</span>
            </span>
          </motion.div>
        </motion.div>

        {/* ── STATS ROW ── */}
        <motion.div variants={block} className="hero-stats" data-agent="ul.stats" data-agent-order="11">
          {[
            { num: 'BE CSE', label: 'Engineering roots' },
            { num: 'MBA HR', label: 'People lens' },
            { num: 'NCG', label: 'Automating, now' },
            { num: 'Bengaluru', label: 'Based in' },
          ].map(stat => (
            <div key={stat.label} className="hero-stat">
              <div className="font-fraunces" style={{ fontSize: '1.3rem', fontWeight: 400, color: 'var(--text)', letterSpacing: '-.02em' }}>
                {stat.num}
              </div>
              <div style={{ fontSize: '.72rem', color: 'var(--text-3)', fontWeight: 400, letterSpacing: '.08em', textTransform: 'uppercase' }}>
                {stat.label}
              </div>
            </div>
          ))}
        </motion.div>
      </motion.div>

      <AgentBuild containerRef={sectionRef} />

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2, duration: 0.8 }} className="scroll-hint" style={{ position: 'absolute', bottom: 28, left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, zIndex: 1, pointerEvents: 'none' }}>
        <span style={{ fontSize: '.6rem', color: 'var(--text-3)', letterSpacing: '.14em', textTransform: 'uppercase', fontWeight: 400 }}>
          scroll
        </span>
        <motion.div animate={{ y: [0, 7, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }} style={{ width: 1.5, height: 32, background: 'linear-gradient(to bottom, var(--accent), transparent)', borderRadius: 2 }} />
      </motion.div>
    </section>
  )
}
