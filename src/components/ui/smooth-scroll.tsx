"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import useDeviceProfile from "./use-device-profile";

declare global {
  interface Window {
    __lenis?: Lenis;
    __scrollVelocity?: number;
  }
}

/** Scroll to a selector, element or y position through Lenis when it runs, natively otherwise. */
export function smoothScrollTo(target: string | HTMLElement | number) {
  const lenis = typeof window !== "undefined" ? window.__lenis : undefined;
  if (lenis) {
    lenis.scrollTo(target, { offset: typeof target === "number" ? 0 : -24, duration: 1.4 });
    return;
  }
  if (typeof target === "number") window.scrollTo({ top: target, behavior: "smooth" });
  else {
    const el = typeof target === "string" ? document.querySelector(target) : target;
    el?.scrollIntoView({ behavior: "smooth" });
  }
}

/* Inertia scrolling for mouse and trackpad. Anchor links glide through Lenis,
   scrolling is held while the loader is up, and the current velocity is
   published on window.__scrollVelocity for effects that react to it. */
export default function SmoothScroll() {
  const { isTouch, prefersReducedMotion } = useDeviceProfile();

  useEffect(() => {
    if (isTouch || prefersReducedMotion) return;

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      anchors: { offset: -24, duration: 1.4 },
    });
    window.__lenis = lenis;
    lenis.on("scroll", (l: Lenis) => {
      window.__scrollVelocity = l.velocity;
    });

    const html = document.documentElement;
    const sync = () => (html.classList.contains("is-loading") ? lenis.stop() : lenis.start());
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(html, { attributes: true, attributeFilter: ["class"] });

    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      mo.disconnect();
      lenis.destroy();
      if (window.__lenis === lenis) window.__lenis = undefined;
      window.__scrollVelocity = 0;
    };
  }, [isTouch, prefersReducedMotion]);

  return null;
}
