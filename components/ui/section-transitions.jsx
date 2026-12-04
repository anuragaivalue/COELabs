"use client";

import React, { useRef } from "react";
import {
  motion,
  useMotionTemplate,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform
} from "motion/react";

/**
 * ============================================================================
 * iValue Center of Excellence — Calm Scroll-Linked Section Transitions (.jsx)
 * ============================================================================
 * Palette-matched to `COELabs/app/globals.css` (iValue Virtual Labs CoE Kit):
 *   - Brand Navy (#071a5c) -> Brand Blue (#0b63d6 / indigo-600) -> Cyan (#00c2f2 / sky-400)
 *   - Light & Dark variants tuned for zero visual fatigue across long scrolling.
 *   - Automatically respects OS "Prefers Reduced Motion" (`useReducedMotion`).
 *
 * QUICK MANUAL TUNING GUIDE:
 *   1. `DEFAULT_OFFSET`: Controls WHEN a transition starts & finishes during scroll.
 *        - `"start 92%"` = starts when the section's top edge enters 92% down the viewport.
 *        - `"start 42%"` = finishes when the section's top edge reaches 42% down the viewport.
 *      Make the second value smaller (e.g. `"start 30%"`) for a slower, longer reveal,
 *      or larger (e.g. `"start 55%"`) for a snappier, earlier reveal.
 *   2. `DEFAULT_SPRING`: Smooths discrete mouse-wheel ticks so motion feels fluid.
 *        - Higher `stiffness` = faster response; higher `damping` = less bounce.
 *   3. `useTransform(progress, inputRange, outputRange)`:
 *        - `inputRange`  = scroll progress milestones from `0` (start) to `1` (complete).
 *        - `outputRange` = CSS values at each milestone (opacity, px offset, blur, scale).
 *   4. Pass `disabled={true}` or a custom `offset={[...]}` prop to override per section.
 * ============================================================================
 */

// Shared scroll window: starts near the bottom of the screen and settles before mid-screen
const DEFAULT_OFFSET = ["start 92%", "start 42%"];

// Calm spring damping so scroll-linked values glide smoothly without wheel-tick jitter
const DEFAULT_SPRING = {
  stiffness: 140,
  damping: 28,
  mass: 0.35
};

/**
 * Internal helper hook: attaches a scroll listener to `ref` and returns
 * a spring-smoothed `progress` MotionValue (`0` -> `1`) plus `reduced` flag.
 */
function useCalmScrollProgress(ref, offset = DEFAULT_OFFSET) {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset
  });
  const smoothProgress = useSpring(scrollYProgress, DEFAULT_SPRING);
  return { progress: smoothProgress, prefersReduced };
}

/**
 * ============================================================================
 * 1. FocusGlideSection
 * ============================================================================
 * Calm optical focus-in: gently glides upward, resolves a subtle lens blur,
 * and reveals a delicate hairline accent at the top edge.
 * Ideal for: General content sections, feature grids, and narrative blocks.
 */
export function FocusGlideSection({
  children,
  className = "",
  offset = DEFAULT_OFFSET,
  disabled = false
}) {
  const ref = useRef(null);
  const { progress, prefersReduced } = useCalmScrollProgress(ref, offset);

  // Opacity: starts partially visible (0.28) to avoid harsh blank flashes, settles at 1 by 70%
  const opacity = useTransform(progress, [0, 0.7, 1], [0.28, 1, 1]);
  // Vertical glide distance in pixels (lower = calmer; increase to ~30 for stronger motion)
  const y = useTransform(progress, [0, 1], [22, 0]);
  // Subtle scale settle (keep close to 1.0 to avoid layout-jump fatigue)
  const scale = useTransform(progress, [0, 1], [0.988, 1]);
  // Whisper-soft optical blur in pixels (0px once settled for crisp text)
  const blurPx = useTransform(progress, [0, 0.75, 1], [4, 0, 0]);
  const filter = useMotionTemplate`blur(${blurPx}px)`;
  // Delicate top seam glow fades gently as section comes into focus
  const lineOpacity = useTransform(progress, [0, 0.45, 1], [0, 0.7, 0.25]);
  const lineScaleX = useTransform(progress, [0, 0.85], [0.25, 1]);

  if (disabled || prefersReduced) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* Decorative top focus hairline (pointer-events-none so it never blocks clicks) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 overflow-x-clip flex justify-center"
      >
        <motion.div
          style={{ opacity: lineOpacity, scaleX: lineScaleX }}
          className="h-px w-2/3 max-w-3xl origin-center bg-gradient-to-r from-transparent via-indigo-500/45 to-transparent dark:via-sky-400/50"
        />
      </div>

      <motion.div
        style={{ opacity, y, scale, filter }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * ============================================================================
 * 2. EditorialMaskSection
 * ============================================================================
 * Architectural curtain reveal: lifts content cleanly from a shallow clip-path
 * mask while drawing an understated editorial hairline rule across the top edge.
 * Ideal for: Editorial headings, stats strips, and structured cards.
 */
export function EditorialMaskSection({
  children,
  className = "",
  offset = DEFAULT_OFFSET,
  disabled = false
}) {
  const ref = useRef(null);
  const { progress, prefersReduced } = useCalmScrollProgress(ref, offset);

  // Shallow top-inset reveal (10% -> 0%): keeps reveal crisp without hiding tall sections
  const insetTop = useTransform(progress, [0, 0.85, 1], [10, 0, 0]);
  const clipPath = useMotionTemplate`inset(${insetTop}% 0% 0% 0%)`;
  // Calm upward rise paired with the mask opening
  const y = useTransform(progress, [0, 0.9], [18, 0]);
  const opacity = useTransform(progress, [0, 0.65], [0.35, 1]);
  // Editorial hairline rule draws left-to-right across the top seam
  const ruleScaleX = useTransform(progress, [0, 0.85], [0, 1]);
  const ruleOpacity = useTransform(progress, [0, 0.3, 1], [0, 0.65, 0.2]);

  if (disabled || prefersReduced) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* Editorial hairline accent (iValue blue in light mode, luminous cyan in dark mode) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 overflow-x-clip"
      >
        <motion.div
          style={{ scaleX: ruleScaleX, opacity: ruleOpacity }}
          className="h-px w-full origin-left bg-gradient-to-r from-indigo-600/40 via-sky-500/45 to-transparent dark:from-sky-400/50 dark:via-indigo-400/40 dark:to-transparent"
        />
      </div>

      <motion.div
        style={{ clipPath, y, opacity }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * ============================================================================
 * 3. RadialApertureSection
 * ============================================================================
 * Soft circular iris expansion: opens smoothly from a wide center aperture
 * with a whisper-soft radial cyan/blue halo that fades away as it settles.
 * Ideal for: Showcase sections, bento grids, and visual centerpieces.
 */
export function RadialApertureSection({
  children,
  className = "",
  offset = DEFAULT_OFFSET,
  disabled = false
}) {
  const ref = useRef(null);
  const { progress, prefersReduced } = useCalmScrollProgress(ref, offset);

  // Aperture radius (%) — starts at 58% so content never looks cramped, expands to 145% (full)
  const radiusPct = useTransform(progress, [0, 0.9, 1], [58, 145, 145]);
  const clipPath = useMotionTemplate`circle(${radiusPct}% at 50% 42%)`;
  const opacity = useTransform(progress, [0, 0.6], [0.35, 1]);
  const scale = useTransform(progress, [0, 1], [0.985, 1]);
  // Soft ambient halo rises gently mid-transition, then settles quietly to 0
  const haloOpacity = useTransform(progress, [0, 0.45, 1], [0, 0.45, 0]);
  const haloScale = useTransform(progress, [0, 1], [0.85, 1.12]);

  if (disabled || prefersReduced) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* Subtle radial atmospheric halo (soft iValue blue/cyan, never harsh) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden flex items-start justify-center"
      >
        <motion.div
          style={{ opacity: haloOpacity, scale: haloScale }}
          className="mt-6 h-56 w-2/3 max-w-3xl rounded-full bg-radial from-sky-400/18 via-indigo-500/10 to-transparent blur-3xl dark:from-sky-400/22 dark:via-indigo-500/14 dark:to-transparent"
        />
      </div>

      <motion.div
        style={{ clipPath, opacity, scale }}
        className="relative will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * ============================================================================
 * 4. DualGateLaserSection
 * ============================================================================
 * Refined symmetrical split-gate sweep: two delicate center-out hairline beams
 * glide horizontally along the top seam (soft blue/cyan glow, zero harsh strobe)
 * as the section eases gently into view.
 * Ideal for: Technical matrices, security stacks, and telemetry bands.
 */
export function DualGateLaserSection({
  children,
  className = "",
  offset = DEFAULT_OFFSET,
  disabled = false
}) {
  const ref = useRef(null);
  const { progress, prefersReduced } = useCalmScrollProgress(ref, offset);

  // Split beams expand smoothly from center (0 -> 1) across left and right halves
  const gateScaleX = useTransform(progress, [0, 0.85], [0, 1]);
  // Beam brightness peaks softly at 45% scroll, then dims to a quiet seam border
  const beamOpacity = useTransform(progress, [0, 0.45, 1], [0.1, 0.85, 0.25]);
  // Soft diffused companion glow (kept subtle to prevent eye strain)
  const glowOpacity = useTransform(progress, [0, 0.45, 1], [0, 0.4, 0]);
  // Content settles smoothly beneath the opening gate
  const y = useTransform(progress, [0, 0.9], [18, 0]);
  const opacity = useTransform(progress, [0, 0.65], [0.32, 1]);

  if (disabled || prefersReduced) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* Symmetrical dual-gate hairline seam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 overflow-x-clip flex items-center justify-center"
      >
        <div className="relative flex w-full max-w-6xl items-center">
          {/* Left half beam expanding right-to-left from center */}
          <motion.div
            style={{ scaleX: gateScaleX, opacity: beamOpacity }}
            className="h-px flex-1 origin-right bg-gradient-to-l from-indigo-600/65 via-sky-500/45 to-transparent dark:from-sky-400/75 dark:via-indigo-400/45 dark:to-transparent"
          />
          {/* Right half beam expanding left-to-right from center */}
          <motion.div
            style={{ scaleX: gateScaleX, opacity: beamOpacity }}
            className="h-px flex-1 origin-left bg-gradient-to-r from-indigo-600/65 via-sky-500/45 to-transparent dark:from-sky-400/75 dark:via-indigo-400/45 dark:to-transparent"
          />
          {/* Soft ambient seam diffusion (replaces harsh wide laser flash) */}
          <motion.div
            style={{ scaleX: gateScaleX, opacity: glowOpacity }}
            className="absolute inset-x-12 -top-1.5 h-3 origin-center rounded-full bg-gradient-to-r from-transparent via-sky-400/35 to-transparent blur-md dark:via-sky-400/45"
          />
        </div>
      </div>

      <motion.div
        style={{ y, opacity }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * ============================================================================
 * 5. ThermalHazeSection
 * ============================================================================
 * Calm atmospheric shimmer sweep (re-tuned to iValue Navy -> Blue -> Cyan):
 * a quiet horizontal gradient wash drifts across the top edge while a light
 * optical haze resolves cleanly into full sharpness.
 * Ideal for: Performance highlights, accelerators, and ROI / impact callouts.
 */
export function ThermalHazeSection({
  children,
  className = "",
  offset = DEFAULT_OFFSET,
  disabled = false
}) {
  const ref = useRef(null);
  const { progress, prefersReduced } = useCalmScrollProgress(ref, offset);

  // Gentle horizontal drift across the section seam (-18% -> +18%)
  const sweepX = useTransform(progress, [0, 1], ["-18%", "18%"]);
  // Haze wash peaks softly mid-scroll, then dissipates cleanly
  const hazeOpacity = useTransform(progress, [0, 0.45, 1], [0, 0.55, 0]);
  // Light optical blur (3.5px -> 0px) and soft rise (16px -> 0px)
  const blurPx = useTransform(progress, [0, 0.72, 1], [3.5, 0, 0]);
  const filter = useMotionTemplate`blur(${blurPx}px)`;
  const y = useTransform(progress, [0, 0.9], [16, 0]);
  const opacity = useTransform(progress, [0, 0.65], [0.35, 1]);

  if (disabled || prefersReduced) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* Cool blue/cyan atmospheric sweep (palette-matched, zero harsh amber flash) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 overflow-hidden"
      >
        <motion.div
          style={{ x: sweepX, opacity: hazeOpacity }}
          className="mx-auto h-24 w-3/4 max-w-4xl rounded-full bg-gradient-to-r from-transparent via-indigo-500/12 to-sky-400/14 blur-2xl dark:via-indigo-500/18 dark:to-sky-400/20"
        />
      </div>

      <motion.div
        style={{ opacity, y, filter }}
        className="relative will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * ============================================================================
 * 6. SmokyMistSection
 * ============================================================================
 * Quiet parting mist: two low-contrast atmospheric clouds drift gently apart
 * and fade out as the section emerges smoothly into clear focus.
 * Ideal for: Ecosystem directories, partner showcases, and insights sections.
 */
export function SmokyMistSection({
  children,
  className = "",
  offset = DEFAULT_OFFSET,
  disabled = false
}) {
  const ref = useRef(null);
  const { progress, prefersReduced } = useCalmScrollProgress(ref, offset);

  // Two soft mist plumes drift gently outward in opposite directions
  const leftCloudX = useTransform(progress, [0, 1], [-12, -56]);
  const rightCloudX = useTransform(progress, [0, 1], [12, 56]);
  // Mist veil fades out gracefully so the reading canvas stays completely clean
  const mistOpacity = useTransform(progress, [0, 0.4, 1], [0.55, 0.45, 0]);
  // Content rises calmly from beneath the parting mist
  const y = useTransform(progress, [0, 0.9], [20, 0]);
  const opacity = useTransform(progress, [0, 0.7], [0.3, 1]);

  if (disabled || prefersReduced) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* Parting atmospheric mist layers (soft slate/indigo/cyan) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-44 overflow-hidden"
      >
        <motion.div
          style={{ x: leftCloudX, opacity: mistOpacity }}
          className="absolute -top-6 left-[10%] h-40 w-72 sm:w-96 rounded-full bg-indigo-500/8 blur-3xl dark:bg-sky-400/12"
        />
        <motion.div
          style={{ x: rightCloudX, opacity: mistOpacity }}
          className="absolute -top-4 right-[10%] h-40 w-72 sm:w-96 rounded-full bg-sky-400/10 blur-3xl dark:bg-indigo-500/14"
        />
      </div>

      <motion.div
        style={{ y, opacity }}
        className="relative will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * ============================================================================
 * 7. ChevronBladeSection
 * ============================================================================
 * Precision angled reveal: opens a subtle architectural V-chevron polygon edge
 * smoothly into a full rectangle as you scroll, paired with a faint geometric
 * top seam highlight that disappears once open.
 * Ideal for: Closing CTAs, contact bands, and high-emphasis divider sections.
 */
export function ChevronBladeSection({
  children,
  className = "",
  offset = DEFAULT_OFFSET,
  disabled = false
}) {
  const ref = useRef(null);
  const { progress, prefersReduced } = useCalmScrollProgress(ref, offset);

  // Outer corner drop (%): starts at a calm 6% angle and flattens cleanly to 0%
  const edgeDropPct = useTransform(progress, [0, 0.85, 1], [6, 0, 0]);
  const clipPath = useMotionTemplate`polygon(0% ${edgeDropPct}%, 50% 0%, 100% ${edgeDropPct}%, 100% 100%, 0% 100%)`;
  const y = useTransform(progress, [0, 0.9], [16, 0]);
  const opacity = useTransform(progress, [0, 0.65], [0.35, 1]);
  // Faint chevron apex highlight eases out as the polygon flattens
  const apexOpacity = useTransform(progress, [0, 0.45, 0.9], [0, 0.55, 0]);

  if (disabled || prefersReduced) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* Subtle geometric top-center accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 overflow-x-clip flex justify-center"
      >
        <motion.div
          style={{ opacity: apexOpacity }}
          className="h-px w-1/2 max-w-xl bg-gradient-to-r from-transparent via-indigo-600/50 to-transparent dark:via-sky-400/55"
        />
      </div>

      <motion.div
        style={{ clipPath, y, opacity }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
