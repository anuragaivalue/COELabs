"use client";

import React, { useRef, useEffect } from "react";
import { useTheme } from "@/lib/theme-context";

/* ============================================================
   FULL-IMAGE TOP-TO-BOTTOM SCROLL PANNING CONFIGURATION
   Maps page scroll progress (0% -> 100%) across the entire
   vertical height of `site-bg.png` (Light) and `site-bg-dark.png` (Dark).
   ============================================================ */
export const BG_SCROLL_CONFIG = {
  // Smooth scroll interpolation factor (0.10 - 0.20 = silky, responsive)
  easingFactor: 0.14,
  smoothEasing: true,
};

export const LIGHT_BG_CONFIG = {
  artworkSrc: "/assets/img/site-bg.png",
  artworkOpacity: 0.78,
  artworkFilter: "contrast(1.04) saturate(1.08)",
  topCropPx: 0,
  veilOpacity: 0.26,
  veilGradient: "from-slate-50/70 via-white/30 to-[#eef6ff]/40",
  glowOpacity: 0.6,
  glowRadial:
    "radial-gradient(1200px 480px at 0% 0%, rgba(11, 99, 214, 0.08), transparent 60%), radial-gradient(900px 460px at 100% 0%, rgba(0, 194, 242, 0.08), transparent 60%)",
};

export const DARK_BG_CONFIG = {
  artworkSrc: "/assets/img/site-bg-dark.png",
  artworkOpacity: 0.82,
  artworkFilter: "contrast(1.06) saturate(1.08)",
  // Trims the faint top border strip in site-bg-dark.png so dark mode starts cleanly
  topCropPx: 18,
};

/**
 * SiteBackground Component
 * Smoothly scrolls from the very top (0%) to the very bottom (100%) of the
 * full vertical background image as the user scrolls through any page:
 * - Light Mode: `/assets/img/site-bg.png` (782x2011)
 * - Dark Mode : `/assets/img/site-bg-dark.png` (941x1672)
 */
export function SiteBackground() {
  const { theme, mounted } = useTheme();
  const isDark = mounted ? theme === "dark" : false;

  const lightImgRef = useRef(null);
  const darkImgRef = useRef(null);
  const isDarkRef = useRef(isDark);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let currentLightY = LIGHT_BG_CONFIG.topCropPx;
    let currentDarkY = DARK_BG_CONFIG.topCropPx;
    let targetLightY = LIGHT_BG_CONFIG.topCropPx;
    let targetDarkY = DARK_BG_CONFIG.topCropPx;
    let animationFrameId = null;
    let isRunning = false;

    const computeTargets = () => {
      const viewportH = window.innerHeight || 1;
      const docHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body ? document.body.scrollHeight : 0
      );
      const maxScrollY = Math.max(0, docHeight - viewportH);
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const progress =
        maxScrollY > 0 ? Math.min(1, Math.max(0, scrollY / maxScrollY)) : 0;

      if (lightImgRef.current) {
        const imgH = lightImgRef.current.offsetHeight || viewportH;
        const topCrop = LIGHT_BG_CONFIG.topCropPx;
        const travel = Math.max(0, imgH - viewportH - topCrop);
        targetLightY = topCrop + progress * travel;
      }

      if (darkImgRef.current) {
        const imgH = darkImgRef.current.offsetHeight || viewportH;
        const topCrop = DARK_BG_CONFIG.topCropPx;
        const travel = Math.max(0, imgH - viewportH - topCrop);
        targetDarkY = topCrop + progress * travel;
      }
    };

    const applyTransforms = () => {
      if (lightImgRef.current) {
        lightImgRef.current.style.transform = `translate3d(0, -${currentLightY.toFixed(2)}px, 0)`;
      }
      if (darkImgRef.current) {
        darkImgRef.current.style.transform = `translate3d(0, -${currentDarkY.toFixed(2)}px, 0)`;
      }
    };

    const renderLoop = () => {
      if (prefersReducedMotion || !BG_SCROLL_CONFIG.smoothEasing) {
        currentLightY = targetLightY;
        currentDarkY = targetDarkY;
        applyTransforms();
        isRunning = false;
        return;
      }

      currentLightY += (targetLightY - currentLightY) * BG_SCROLL_CONFIG.easingFactor;
      currentDarkY += (targetDarkY - currentDarkY) * BG_SCROLL_CONFIG.easingFactor;
      applyTransforms();

      const diffLight = Math.abs(targetLightY - currentLightY);
      const diffDark = Math.abs(targetDarkY - currentDarkY);

      if (diffLight > 0.15 || diffDark > 0.15) {
        animationFrameId = requestAnimationFrame(renderLoop);
      } else {
        currentLightY = targetLightY;
        currentDarkY = targetDarkY;
        applyTransforms();
        isRunning = false;
      }
    };

    const scheduleUpdate = (immediate = false) => {
      computeTargets();
      if (immediate || prefersReducedMotion || !BG_SCROLL_CONFIG.smoothEasing) {
        currentLightY = targetLightY;
        currentDarkY = targetDarkY;
        applyTransforms();
        return;
      }
      if (!isRunning) {
        isRunning = true;
        animationFrameId = requestAnimationFrame(renderLoop);
      }
    };

    const onScroll = () => scheduleUpdate(false);
    const onResize = () => scheduleUpdate(true);
    const onImgLoad = () => scheduleUpdate(true);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    const lightEl = lightImgRef.current;
    const darkEl = darkImgRef.current;
    if (lightEl) lightEl.addEventListener("load", onImgLoad);
    if (darkEl) darkEl.addEventListener("load", onImgLoad);

    // Recompute if dynamic content changes page height (e.g. Load More / filters / tabs)
    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined" && document.body) {
      resizeObserver = new ResizeObserver(() => scheduleUpdate(false));
      resizeObserver.observe(document.body);
    }

    // Initial sync on mount
    scheduleUpdate(true);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (lightEl) lightEl.removeEventListener("load", onImgLoad);
      if (darkEl) darkEl.removeEventListener("load", onImgLoad);
      if (resizeObserver) resizeObserver.disconnect();
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [isDark]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* ========================================================
          1. LIGHT MODE FULL-HEIGHT ARTWORK (/assets/img/site-bg.png)
         ======================================================== */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={lightImgRef}
        src={LIGHT_BG_CONFIG.artworkSrc}
        alt=""
        style={{
          opacity: isDark ? 0 : LIGHT_BG_CONFIG.artworkOpacity,
          filter: isDark ? "none" : LIGHT_BG_CONFIG.artworkFilter,
          willChange: "transform",
        }}
        className="absolute inset-x-0 top-0 block w-full h-auto min-h-screen object-cover object-top transition-opacity duration-700 ease-in-out"
      />

      {/* Light Mode Gentle Atmospheric Veil for crisp text legibility */}
      <div
        style={{ opacity: isDark ? 0 : LIGHT_BG_CONFIG.veilOpacity }}
        className={`absolute inset-0 bg-gradient-to-b ${LIGHT_BG_CONFIG.veilGradient} transition-opacity duration-700 ease-in-out`}
      />

      {/* Light Mode Soft Brand Blue/Cyan Radial Glow */}
      <div
        style={{
          backgroundImage: LIGHT_BG_CONFIG.glowRadial,
          opacity: isDark ? 0 : LIGHT_BG_CONFIG.glowOpacity,
        }}
        className="absolute inset-0 transition-opacity duration-700 ease-in-out"
      />

      {/* ========================================================
          2. DARK MODE FULL-HEIGHT ARTWORK (/assets/img/site-bg-dark.png)
         ======================================================== */}
      {/* Deep Brand Ink base underneath dark artwork */}
      <div
        className={`absolute inset-0 bg-[#060d21] transition-opacity duration-700 ease-in-out ${
          isDark ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={darkImgRef}
        src={DARK_BG_CONFIG.artworkSrc}
        alt=""
        style={{
          opacity: isDark ? DARK_BG_CONFIG.artworkOpacity : 0,
          filter: isDark ? DARK_BG_CONFIG.artworkFilter : "none",
          willChange: "transform",
        }}
        className="absolute inset-x-0 top-0 block w-full h-auto min-h-screen object-cover object-top transition-opacity duration-700 ease-in-out"
      />

      {/* Dark Mode Ambient Brand Blue & Cyan Depth */}
      <div
        className={`absolute inset-0 pointer-events-none transition-opacity duration-700 ease-in-out
          bg-[radial-gradient(ellipse_at_85%_85%,rgba(0,194,242,0.14),transparent_48%),radial-gradient(ellipse_at_15%_18%,rgba(11,99,214,0.18),transparent_52%)]
          ${isDark ? "opacity-100" : "opacity-0"}`}
      />

      {/* Deep Brand Ink Edge Vignette for high-contrast content readability */}
      <div
        className={`absolute inset-0 pointer-events-none transition-opacity duration-700
          bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(6,13,33,0.68)_100%)]
          ${isDark ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}

export default SiteBackground;
