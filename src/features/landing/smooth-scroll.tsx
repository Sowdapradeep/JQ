"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Inertial scrolling on the landing page. Runs requestAnimationFrame only while
 * scrolling is active so idle pages consume zero main-thread CPU.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.1, anchors: true });
    let frame = 0;
    let idleTimer = 0;

    const stopLater = () => {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        cancelAnimationFrame(frame);
        frame = 0;
      }, 1200);
    };

    const wake = () => {
      stopLater();
      if (frame) return;
      frame = requestAnimationFrame(function raf(time) {
        lenis.raf(time);
        if (frame) frame = requestAnimationFrame(raf);
      });
    };

    window.addEventListener("wheel", wake, { passive: true });
    window.addEventListener("touchstart", wake, { passive: true });
    window.addEventListener("keydown", wake, { passive: true });
    window.addEventListener("scroll", wake, { passive: true });

    return () => {
      window.clearTimeout(idleTimer);
      cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener("wheel", wake);
      window.removeEventListener("touchstart", wake);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("scroll", wake);
      lenis.destroy();
    };
  }, []);
  return null;
}
