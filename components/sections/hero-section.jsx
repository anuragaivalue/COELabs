"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { IValueEmblem } from "@/components/ui/ivalue-logo";
import { Search, X, Server, ArrowRight } from "lucide-react";

export function HeroSection() {
  const rotatingTaglines = [
    "Empowering Digital Transformation with Unified Multistack Solutions",
    "Accelerate Innovation with Our Integrated Cybersecurity and Datacentre Expertise",
    "Redefining Business Resilience Through Advanced Technology Stacks",
    "Your Partner in Building a Future-Ready Digital Ecosystem",
    "From Data to Insight, Security to Efficiency - We Cover It All",
    "Leading the Way in Multistack Excellence for a Secure and Scalable Tomorrow",
    "Experience Seamless Integration and Unmatched Performance",
    "Innovate, Secure, and Scale with Our Comprehensive Multistack Solutions",
    "Transforming Challenges into Opportunities with Cutting-Edge Technology"
  ];

  const [taglineIndex, setTaglineIndex] = useState(0);
  const [heroSearch, setHeroSearch] = useState("");
  const [activeTags, setActiveTags] = useState([]);

  const quickTags = [
    "EDR / XDR",
    "Identity & PAM",
    "Cloud Security",
    "Data Loss Prevention (DLP)",
    "Zero Trust (ZTNA)",
    "WAAP / AppSec",
    "BFSI Compliance",
    "Check Point",
    "SentinelOne",
    "CyberArk"
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setTaglineIndex((prev) => (prev + 1) % rotatingTaglines.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [rotatingTaglines.length]);

  const toggleTag = (tag) => {
    if (activeTags.includes(tag)) {
      setActiveTags(activeTags.filter((t) => t !== tag));
    } else {
      setActiveTags([...activeTags, tag]);
    }
  };

  const removeTag = (tag) => {
    setActiveTags(activeTags.filter((t) => t !== tag));
  };

  const clearAllSearch = () => {
    setActiveTags([]);
    setHeroSearch("");
  };

  const handleHeroSearchSubmit = (e) => {
    e.preventDefault();
    const queryParts = [...activeTags];
    if (heroSearch.trim()) {
      queryParts.push(heroSearch.trim());
    }
    const combinedQuery = queryParts.join(" ");

    if (combinedQuery) {
      window.location.href = `#values?search=${encodeURIComponent(combinedQuery)}`;
    } else {
      window.location.href = "#values";
    }
  };

  return (
    /* Bottom-left placement: `items-end justify-start` anchors the hero text block
       to the lower-left corner while keeping the upper & right video unobstructed.
       Adjust `pb-*` to move the text slightly higher/lower from the bottom edge. */
    <section
      id="hero"
      className="relative flex min-h-[68vh] sm:min-h-[76vh] lg:min-h-[82vh] items-end justify-start pt-28 pb-10 sm:pt-32 sm:pb-14 md:pb-16 lg:pb-20 overflow-hidden scroll-mt-20"
    >
      {/* =====================================================================
          SPOTLIGHT HERO BACKGROUND VIDEO — LIGHTING, WATERMARK CROP & SEAMLESS FADE
          Manual tuning guide:
          1. WATERMARK CROP (`scale-[1.12] object-[50%_44%]` on <video>):
             - Increase `scale-[...]` (e.g. `scale-[1.15]`) to crop edges tighter.
             - Adjust `object-[50%_44%]` (2nd % = vertical focal point) to shift framing.
          2. VIDEO LIGHTING FILTERS (on <video>):
             - Light mode: `opacity-90 brightness-[0.98] contrast-[1.08] saturate-[1.08]`
               keeps the light waves crisp and dimensional without washing them out.
             - Dark mode : `dark:opacity-72 dark:brightness-[0.76] dark:contrast-[1.12]`
               calms bright highlights so waves look naturally luminous in Dark mode.
          3. SEAMLESS BOTTOM-EDGE DISSOLVE (`maskImage` on this wrapper):
             - Dissolves the video + tint overlays smoothly to 100% transparent from
               64% -> 100% height so the underlying SiteBackground shows through with
               zero horizontal seam. Lower `64%` (e.g. `55%`) for a longer fade, or
               raise it (e.g. `75%`) for a sharper bottom fade.
         ===================================================================== */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        style={{
          maskImage:
            "linear-gradient(to bottom, black 64%, rgba(0, 0, 0, 0.65) 82%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 64%, rgba(0, 0, 0, 0.65) 82%, transparent 100%)"
        }}
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="h-full w-full object-cover object-[50%_44%] scale-[1.12] opacity-90 brightness-[0.98] contrast-[1.08] saturate-[1.08] dark:opacity-72 dark:brightness-[0.76] dark:contrast-[1.12] dark:saturate-[1.05] select-none transition-[opacity,filter] duration-500"
        >
          {/* Primary asset located in public/assets/video/hero-bg.mp4, with /videos/hero-bg.mp4 fallback */}
          <source src="/assets/video/hero-bg.mp4" type="video/mp4" />
          <source src="/videos/hero-bg.mp4" type="video/mp4" />
        </video>

        {/* Subtle overall theme-matched tint (very light so video waves stay vivid in Light mode and balanced in Dark mode) */}
        <div className="absolute inset-0 bg-indigo-50/15 dark:bg-[#060d21]/28" />

        {/* Localized bottom-left radial contrast scrim strictly behind the lower-left text block */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_65%_at_0%_100%,rgba(248,250,252,0.84),rgba(238,246,255,0.44)_46%,transparent_78%)] dark:bg-[radial-gradient(ellipse_70%_65%_at_0%_100%,rgba(6,13,33,0.86),rgba(7,26,92,0.46)_46%,transparent_78%)]" />

        {/* Soft bottom-right corner blend inside the mask to cleanly hide any residual corner watermark */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_100%_100%,rgba(238,246,255,0.62),transparent_34%)] dark:bg-[radial-gradient(circle_at_100%_100%,rgba(7,26,92,0.72),transparent_34%)]" />
      </div>

      {/* Bottom-left foreground text container — adjust `max-w-xl sm:max-w-2xl` to widen/narrow the lower-left text column */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 sm:px-10">
        <div className="flex max-w-xl sm:max-w-2xl flex-col items-start text-left">

          {/* 1. Main Heading (left-aligned, crisp contrast over bottom-left scrim) */}
          <h1 className="font-sans text-3xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-4xl md:text-5xl dark:text-white leading-[1.12] drop-shadow-2xs">
            Unlock the Full Potential of Your IT Infrastructure
            <br />
            with Our{" "}
            <span className="text-sky-300 dark:text-sky-400">COE</span>
          </h1>

          {/* 2. Dynamic rotating subtitle anchored neatly beneath the heading */}
          <div className="mt-4 min-h-[3rem] flex items-start justify-start">
            <p className="max-w-xl border-l-2 border-indigo-600/80 pl-3.5 font-display text-sm sm:text-base font-semibold text-indigo-800 leading-relaxed transition-all duration-500 dark:border-sky-400/80 dark:text-sky-300">
              {rotatingTaglines[taglineIndex]}
            </p>
          </div>


          {/* CTA Buttons - De-emphasized PoC with high-value enterprise terminology */}
          {/* <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Button href="#values" variant="solid" size="lg">
              Explore 34+ Solution Stacks
            </Button>
            <Button href="/request-access" variant="outline" size="lg">
              Request Architecture Blueprint
            </Button>
          </div> */}

        </div>
      </div>
    </section>
  );
}
