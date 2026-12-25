import "./globals.css";
import "./device-optimization.css";
import "./sections.css";
import Script from "next/script";
import CursorGlow from "@/components/ui/cursor-glow";
import SmoothScroll from "@/components/ui/smooth-scroll";
import ScrollProgress from "@/components/ui/scroll-progress";
import SideNav from "@/components/ui/side-nav";
import PageIntro from "@/components/PageIntro";
import SiteBackground from "@/components/ui/site-background";
import MotionProvider from "@/components/ui/motion-provider";
import CommandPalette from "@/components/ui/command-palette";
import BackToTop from "@/components/ui/back-to-top";
import CursorTrail from "@/components/ui/cursor-trail";
import EasterEgg from "@/components/ui/easter-egg";
import ScrollFlag from "@/components/ui/scroll-flag";
import Spotlight from "@/components/ui/spotlight";
import TabTitle from "@/components/ui/tab-title";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

// Fonts ship with the site (variable woff2, OFL) so builds never depend on
// downloading them from Google Fonts, which made deploys fail.
const fraunces = localFont({
  src: [
    { path: "./fonts/fraunces-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/fraunces-latin-wght-italic.woff2", weight: "100 900", style: "italic" },
  ],
  variable: "--font-fraunces",
  display: "swap",
});

const dmSans = localFont({
  src: [{ path: "./fonts/dm-sans-latin-wght-normal.woff2", weight: "100 1000", style: "normal" }],
  variable: "--font-dm-sans",
  display: "swap",
});

const mono = localFont({
  src: [{ path: "./fonts/jetbrains-mono-latin-wght-normal.woff2", weight: "100 800", style: "normal" }],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL = "https://dhanushkumar-portfolio-coral.vercel.app";

const GA_ID = "G-61E6D87NT5";

const TITLE = "Dhanush Kumar R · AI Automation Engineer · Tech × HR";
const DESCRIPTION =
  "Portfolio of Dhanush Kumar R (Arco): AI Automation Engineer at Netconnect Global (NCG). BE in Computer Science + MBA in HR, building AI workflows that give people their time back.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    "Dhanush Kumar R",
    "Arco",
    "AI Automation Engineer",
    "Workflow Automation",
    "AI Agents",
    "HR Tech",
    "Talent Acquisition",
    "Bengaluru",
  ],
  authors: [{ name: "Dhanush Kumar R" }],
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: TITLE,
    description: DESCRIPTION,
    siteName: "Dhanush Kumar R",
    images: [{ url: "/profile-full.jpg", alt: "Dhanush Kumar R" }],
  },
  twitter: {
    card: "summary",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/profile-full.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
    { media: "(prefers-color-scheme: light)", color: "#f8f7f4" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${fraunces.variable} ${dmSans.variable} ${mono.variable}`}
      suppressHydrationWarning
      style={{ backgroundColor: "#0a0a0a", colorScheme: "dark" }}
    >
      <head>
        {/* Theme init must be in head to run before body renders. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){
  var t=localStorage.getItem('arco-theme');
  var dark=t!=='light';
  var bg=dark?'#0a0a0a':'#f8f7f4';
  document.documentElement.classList.toggle('dark',dark);
  document.documentElement.style.backgroundColor=bg;
  document.documentElement.style.colorScheme=dark?'dark':'light';
  var s=document.createElement('style');
  s.textContent='body{background-color:'+bg+'}';
  document.head.appendChild(s);
})();`,
          }}
        />
        {/* The intro plays once per browser session; hide it before first paint after that. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem('intro-seen'))document.documentElement.classList.add('intro-seen')}catch(e){}`,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {/* Google Analytics 4 */}
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
          strategy="afterInteractive"
        />
        <Script id="ga-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${GA_ID}', { page_path: window.location.pathname });
          `}
        </Script>

        <SiteBackground />
        <CommandPalette />
        <BackToTop />
        <CursorTrail />
        <EasterEgg />
        <ScrollFlag />
        <Spotlight />
        <TabTitle />
        <MotionProvider>
          <PageIntro />
          <ScrollProgress />
          <SmoothScroll />
          <CursorGlow />
          <SideNav />
          {children}
        </MotionProvider>
      </body>
    </html>
  );
}
