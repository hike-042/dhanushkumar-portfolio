// page.tsx - PERFORMANCE-FIXED
// Removed: zoom-parallax, cursor-glow
// All sections load cleanly with no layout shift or black voids

import Navbar from '@/components/Navbar'
import Hero from '@/components/Hero'
import Marquee from '@/components/ui/marquee'
import About from '@/components/About'
import Experience from '@/components/Experience'
import Projects from '@/components/Projects'
import Automation from '@/components/Automation'
import Contact from '@/components/Contact'
import Persona from '@/components/Persona'
import Gallery from '@/components/Gallery'
import Lens from '@/components/Lens'
import ScrollSkew from '@/components/ui/scroll-skew'
import Footer from '@/components/Footer'
import Manifesto from '@/components/Manifesto'
// The 3D climb story is on hold until the real avatar is ready.
// import ClimbStory from '@/components/ClimbStory'
import Unveil from '@/components/ui/unveil'
import Tilt from '@/components/ui/tilt'

const Divider = () => (
  <div style={{ height: 1, background: 'var(--line)', margin: 0 }} />
)

export default function Home() {
  return (
    <main id="main" tabIndex={-1} style={{ background: 'var(--bg)', minHeight: '100vh', outline: 'none' }}>
      <Navbar />
      <ScrollSkew>
        <Hero />
        {/* <ClimbStory /> goes here, between the hero and the marquee */}
        <Marquee />
        <Manifesto />
        <Experience />
        <Divider />
        <About />
        <Divider />
        <Automation />
        <Divider />
        <Projects />
        <Divider />
        <Persona />
        <Divider />
        <Gallery />
        <Lens />
        <Contact />
      </ScrollSkew>

      <Footer />
      <Unveil />
      <Tilt />
    </main>
  )
}
