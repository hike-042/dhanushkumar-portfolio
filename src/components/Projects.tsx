'use client'

import { useEffect, useRef, useState } from 'react'
import WordReveal from './ui/word-reveal'
import SectionLabel from './ui/section-label'
import AgentSection from './ui/agent-section'
import HScroll from './ui/h-scroll'
import Roll from './ui/roll'
import Image from 'next/image'

type Preview = 'globe' | 'risk' | 'chat' | 'comet' | 'store' | 'venue'

interface Project {
  id: string
  title: string
  kicker: string
  desc: string
  tags: string[]
  preview: Preview
  url?: string
  live?: string
  code?: string
  size?: 'wide'
  photo?: { src: string; w: number; h: number; caption: string }
}

const PROJECTS: Project[] = [
  {
    id: 'atlas',
    title: 'The Grand Line Atlas',
    kicker: 'WebGL · 3D',
    desc: 'An original, fan-made interactive globe of the One Piece world: islands, crews and story connections you can spin, search and fly to. Hand-made map art and landmark models, with a Log Pose that points the way.',
    tags: ['Three.js', '3d-force-graph', 'Vite', 'JavaScript'],
    preview: 'globe',
    url: 'onepiece-atlas.vercel.app',
    live: 'https://onepiece-atlas.vercel.app',
    code: 'https://github.com/hike-042/onepiece-atlas',
    size: 'wide',
  },
  {
    id: 'nlp',
    title: 'Suicidal Ideation Detection',
    kicker: 'NLP · Research',
    desc: 'Classifies social-media text into four risk tiers using classical ML, LSTM / TextCNN and DistilBERT, with a FastAPI app running a tiered LLM agent review. Research only, never a clinical tool.',
    tags: ['Python', 'DistilBERT', 'FastAPI', 'scikit-learn'],
    preview: 'risk',
    code: 'https://github.com/hike-042/suicidal-ideation-detection-nlp',
  },
  {
    id: 'amourai',
    title: 'AmourAI',
    kicker: 'AI · Agents',
    desc: 'A joke chatbot with two talking avatars, voice and lip sync, powered by 18 agents. Built to make people laugh, and to learn multi-agent orchestration.',
    tags: ['Flask', 'Groq', 'Voice', 'Agents'],
    preview: 'chat',
    url: 'amourai-peach.vercel.app',
    live: 'https://amourai-peach.vercel.app',
    code: 'https://github.com/hike-042/amourai',
  },
  {
    id: 'strawhat',
    title: 'Straw Hat Timeskip Reveal',
    kicker: 'Canvas · Interaction',
    desc: 'Move your cursor and a glowing comet trail reveals each crew member’s post-timeskip form underneath. One canvas per section, no framework.',
    tags: ['HTML5 Canvas', 'JavaScript', 'Scroll-snap'],
    preview: 'comet',
    url: 'straw-hat-pirate-crew.vercel.app',
    live: 'https://straw-hat-pirate-crew.vercel.app',
    code: 'https://github.com/hike-042/straw-hat-pirate-crew',
  },
  {
    id: 'djmahal',
    title: 'DJ Mahal Wedding & Convention Hall',
    kicker: 'Client site · Live',
    desc: 'The marketing site for a wedding and convention hall in Madurai: venue, amenities, gallery and a booking calendar marked with Tamil festival and occasion dates.',
    tags: ['Next.js', 'TypeScript', 'Tailwind', 'Framer Motion'],
    preview: 'venue',
    url: 'dj-mahal-website.vercel.app',
    live: 'https://dj-mahal-website.vercel.app',
  },
  {
    id: 'vilcart',
    title: 'Vilcart Inventory Solution',
    kicker: 'Hackathon · 8th place',
    desc: 'A digital inventory system for rural kirana stores, bridging informal commerce and modern supply-chain tools. Built at HackOps 2025.',
    tags: ['Hackathon', 'Inventory', 'Rural Commerce'],
    preview: 'store',
    photo: { src: '/gallery/photo2.jpg', w: 2048, h: 1536, caption: 'Photo from HackOps 2025, where the Vilcart Inventory Solution was built' },
  },
]

const POSTS = [
  {
    title: 'How College Gave Me More Than a Degree',
    date: 'Jun 6, 2025',
    excerpt: 'Hostel life, pandemic memories, and a roommate who became a brother. What no curriculum teaches.',
    tag: 'Life',
    cover: { word: 'Degree+', bg: '#2a3d2f', ink: '#d9f0c9', motif: '🎓' },
  },
  {
    title: 'Mass on Screen, Humble in Life',
    date: 'Jun 3, 2025',
    excerpt: "Why I'll always watch Ajith. Not for the blockbusters, but because he's proof that humility and mass can coexist.",
    tag: 'Cinema',
    cover: { word: 'Mass.', bg: '#3b1d1d', ink: '#ffd2b0', motif: '🎬' },
  },
  {
    title: 'From Classroom Desks to MBA',
    date: 'Jun 3, 2025',
    excerpt: "If you knew me in school, you remember 'that guy'. A story of reinvention, failure, and finding your people.",
    tag: 'Journey',
    cover: { word: 'Again.', bg: '#1d2a44', ink: '#cfe0ff', motif: '🧭' },
  },
]
const BLOG = 'https://dhanushkumarr.blogspot.com/'

/* Small code-drawn previews: each hints at what the project does. */
function PreviewArt({ kind }: { kind: Preview }) {
  switch (kind) {
    case 'globe':
      return (
        <div className="pv pv-globe">
          <div className="pv-sphere">
            <span className="pv-meridians" />
            {[
              [28, 38],
              [52, 30],
              [64, 56],
              [40, 62],
              [72, 40],
            ].map(([x, y], i) => (
              <i key={i} className="pv-island" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.5}s` }} />
            ))}
          </div>
          <span className="pv-orbit" />
          <span className="pv-pose">
            <i />
          </span>
        </div>
      )
    case 'risk':
      return (
        <div className="pv pv-risk font-mono">
          <span className="pv-input">input: post_text · analysing…</span>
          {[
            ['LOW', 18],
            ['MODERATE', 46],
            ['HIGH · SELF', 82],
            ['HIGH · OTHERS', 9],
          ].map(([k, v], i) => (
            <span key={k} className="pv-tier" style={{ ['--v' as string]: `${v}%`, animationDelay: `${i * 0.15}s` }}>
              <b>{k}</b>
              <i />
            </span>
          ))}
          <span className="pv-escalate">→ escalate to human review</span>
        </div>
      )
    case 'chat':
      return (
        <div className="pv pv-chat">
          <span className="pv-av a">😄</span>
          <span className="pv-av b">😂</span>
          <span className="pv-bub l">Why did the recruiter bring a ladder?</span>
          <span className="pv-bub r">To reach the next level of hiring!</span>
          <span className="pv-typing">
            <i />
            <i />
            <i />
          </span>
        </div>
      )
    case 'comet':
      return (
        <div className="pv pv-comet">
          <span className="pv-hat">👒</span>
          <span className="pv-trail" />
          <span className="pv-head" />
        </div>
      )
    case 'venue':
      return (
        <div className="pv pv-venue font-mono">
          <span className="pv-cal-head">
            <b>Thai 2027</b>
            <span>booking calendar</span>
          </span>
          <span className="pv-cal">
            {Array.from({ length: 28 }, (_, i) => {
              const fest = [3, 13, 14, 25].includes(i)
              const booked = [6, 9, 19, 20].includes(i)
              return (
                <i
                  key={i}
                  className={fest ? 'is-fest' : booked ? 'is-booked' : undefined}
                  style={{ animationDelay: `${(i % 7) * 0.08 + Math.floor(i / 7) * 0.12}s` }}
                >
                  {i + 1}
                </i>
              )
            })}
          </span>
          <span className="pv-cal-key">
            <span><i className="is-fest" /> festival</span>
            <span><i className="is-booked" /> booked</span>
          </span>
        </div>
      )
    case 'store':
      return (
        <div className="pv pv-store font-mono">
          {['Rice 25kg', 'Oil 1L', 'Dal 1kg', 'Soap'].map((s, i) => (
            <span key={s} className="pv-row" style={{ animationDelay: `${i * 0.2}s` }}>
              <b>{s}</b>
              <i style={{ ['--v' as string]: `${[72, 24, 55, 12][i]}%` }} />
            </span>
          ))}
        </div>
      )
  }
}

/* Writing list with a floating preview: hover a title and a cover card
   follows the pointer, lagging a little and tilting with its speed. The
   covers sit stacked in one strip that slides to the hovered post. */
function WritingList() {
  const listRef = useRef<HTMLOListElement>(null)
  const cardRef = useRef<HTMLLIElement>(null)
  const [active, setActive] = useState<number | null>(null)
  const [last, setLast] = useState(0)

  useEffect(() => {
    const list = listRef.current
    const card = cardRef.current
    if (!list || !card) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const target = { x: 0, y: 0 }
    const pos = { x: 0, y: 0 }
    let started = false
    let raf = 0
    const onMove = (e: PointerEvent) => {
      const r = list.getBoundingClientRect()
      target.x = e.clientX - r.left
      target.y = e.clientY - r.top
      if (!started) {
        pos.x = target.x
        pos.y = target.y
        started = true
      }
    }
    const tick = () => {
      const vx = target.x - pos.x
      pos.x += vx * 0.12
      pos.y += (target.y - pos.y) * 0.12
      const tilt = Math.max(-14, Math.min(14, vx * 0.08))
      card.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%) rotate(${tilt.toFixed(2)}deg)`
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    list.addEventListener('pointermove', onMove)
    return () => {
      cancelAnimationFrame(raf)
      list.removeEventListener('pointermove', onMove)
    }
  }, [])

  const show = (i: number) => {
    setActive(i)
    setLast(i)
  }

  return (
    <ol ref={listRef} className={`wr-list${active !== null ? ' has-active' : ''}`} onPointerLeave={() => setActive(null)}>
      <li className="wr-colhead font-mono" aria-hidden="true">
        <span>No.</span>
        <span>Title</span>
        <span>Section</span>
      </li>
      {POSTS.map((p, i) => (
        <li key={p.title} data-agent={`li.post-${i + 1}`}>
          <a
            href={BLOG}
            target="_blank"
            rel="noopener noreferrer"
            className={`wr-row${active === i ? ' is-active' : ''}`}
            onPointerEnter={() => show(i)}
            onFocus={() => setLast(i)}
          >
            <span className="wr-num font-fraunces" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="wr-main">
              <span className="wr-title font-fraunces" data-text={p.title}>
                {p.title}
              </span>
              <span className="wr-excerpt">{p.excerpt}</span>
            </span>
            <span className="wr-meta font-mono">
              <b>{p.tag}</b>
              <span>{p.date}</span>
            </span>
            <span className="wr-arrow" aria-hidden="true">
              ↗
            </span>
          </a>
        </li>
      ))}

      <li ref={cardRef} className={`wr-float${active !== null ? ' is-on' : ''}`} aria-hidden="true">
        <div className="wr-float-strip" style={{ transform: `translateY(${-last * 100}%)` }}>
          {POSTS.map(p => (
            <div key={p.title} className="wr-cover" style={{ background: p.cover.bg, color: p.cover.ink }}>
              <span className="wr-cover-top font-mono">
                <b>{p.tag}</b>
                <span>{p.date}</span>
              </span>
              <span className="wr-cover-motif">{p.cover.motif}</span>
              <span className="wr-cover-word font-fraunces">{p.cover.word}</span>
              <span className="wr-cover-foot font-mono">dhanush on the map</span>
            </div>
          ))}
        </div>
      </li>
    </ol>
  )
}

export default function Projects() {
  return (
    <AgentSection id="projects" word="Work">
      <SectionLabel>Projects</SectionLabel>
      <h2 className="font-fraunces section-title" data-agent="h2.title">
        <WordReveal text={'Work that\nleft a mark.'} />
      </h2>
      <p className="section-sub" data-agent="p.sub">
        <mark className="hl">Things I&apos;ve built and shipped</mark>, from research to the projects I make for fun. Live ones open in a new tab, and the code is on
        GitHub.
      </p>

      <HScroll count={PROJECTS.length + 1} label="Project">
      <div className="pj-grid">
        {PROJECTS.map(p => (
          <article key={p.id} className={`pj-card spot${p.size === 'wide' ? ' is-wide' : ''}`} data-agent={`article.${p.id}`}>
            <div className="pj-window" aria-hidden="true" data-unveil>
              <div className="pj-chrome">
                <span className="flow-dots">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="pj-url font-mono">{p.url ?? (p.code ? `github.com/hike-042/${p.code.split('/').pop()}` : 'hackops-2025 · demo')}</span>
                {p.live && <span className="pj-live-dot" />}
              </div>
              {p.photo ? (
                <div className="pv pv-photo">
                  <Image src={p.photo.src} alt="" width={p.photo.w} height={p.photo.h} sizes="(max-width: 700px) 90vw, 560px" />
                </div>
              ) : (
                <PreviewArt kind={p.preview} />
              )}
            </div>
            {p.photo && <p className="sr-only">{p.photo.caption}</p>}

            <div className="pj-body">
              <span className="pj-kicker font-mono">{p.kicker}</span>
              <h3>{p.title}</h3>
              <p>{p.desc}</p>
              <div className="pj-tags">
                {p.tags.map(t => (
                  <span key={t}>{t}</span>
                ))}
              </div>
              {(p.live || p.code) && (
                <div className="pj-links">
                  {p.live && (
                    <a href={p.live} target="_blank" rel="noopener noreferrer" className="pj-link is-live">
                      <Roll>Open live site</Roll> ↗
                    </a>
                  )}
                  {p.code && (
                    <a href={p.code} target="_blank" rel="noopener noreferrer" className="pj-link">
                      <Roll>Code</Roll> ↗
                    </a>
                  )}
                </div>
              )}
            </div>
          </article>
        ))}

        <aside className="pj-award spot" data-agent="aside.x-culture">
          <span className="pj-award-icon" aria-hidden="true">🌍</span>
          <div>
            <span className="pj-kicker font-mono">Recognition</span>
            <h3>X-Culture International Certificate</h3>
            <p>
              Worked with students across several countries on a market research and product strategy project, and earned the globally
              recognised certificate for cross-cultural teamwork.
            </p>
          </div>
        </aside>
      </div>
      </HScroll>

      {/* ── Writing ── */}
      <div className="wr-head" data-agent="header.writing">
        <SectionLabel style={{ marginTop: 72, marginBottom: 8 }}>Writing</SectionLabel>
        <div className="wr-head-row">
          <h3 className="font-fraunces">Dhanush on the Map</h3>
          <a href={BLOG} target="_blank" rel="noopener noreferrer" className="wr-all">
            <Roll>Read the blog</Roll> ↗
          </a>
        </div>
        <p>Personal essays on college, cinema and reinvention. Not about work, which is exactly why I write them.</p>
      </div>

      <WritingList />
    </AgentSection>
  )
}
