import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { TechnologyStackMatrix } from "@/components/stacks/technology-stack-matrix";
import { ThermalHazeSection } from "@/components/ui/section-transitions";
import {
  TECHNOLOGY_DOMAINS,
  TECHNOLOGY_FRAMEWORKS,
  TECHNOLOGY_TOTAL_CONTROLS
} from "@/data/technology-stacks-data";
import {
  ArrowRight,
  Calculator,
  ChevronRight,
  Layers,
  TrendingUp
} from "lucide-react";

export const metadata = {
  title: "Technology Stacks Suite | iValue Center of Excellence (CoE)",
  description:
    "Explore verified multi-OEM security control matrices across Security Operations Center (SoC), IAM, Endpoint, Cloud Security, and Application Security."
};

export default function TechnologyStacksPage() {
  const uniqueCalculators = new Set(
    TECHNOLOGY_DOMAINS.flatMap((d) => d.relatedCalculators.map((c) => c.href))
  ).size;
  const uniqueMultipliers = new Set(
    TECHNOLOGY_DOMAINS.flatMap((d) => d.relatedMultipliers.map((m) => m.href))
  ).size;

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
      <Navbar />

      <main className="flex-1 pb-20">
        {/* Hero Section */}
        <div className="relative overflow-hidden border-b border-slate-200/80 pt-14 pb-14 sm:pt-20 sm:pb-16 dark:border-sky-400/15">
          <div className="relative mx-auto max-w-7xl px-6 sm:px-10">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-6">
              <Link
                href="/"
                className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors"
              >
                Home
              </Link>
              <ChevronRight className="size-3 text-slate-400" aria-hidden="true" />
              <span className="text-slate-700 dark:text-slate-300">Multi Stacks</span>
              <ChevronRight className="size-3 text-slate-400" aria-hidden="true" />
              <span className="text-indigo-600 dark:text-sky-400">
                Technology Stacks Suite
              </span>
            </nav>

            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/90 bg-white/85 px-3.5 py-1 text-xs font-bold text-indigo-700 shadow-xs backdrop-blur-md dark:border-sky-400/25 dark:bg-[#0b1430]/80 dark:text-sky-300 mb-4">
                <Layers className="size-3.5 text-indigo-600 dark:text-sky-400" aria-hidden="true" />
                <span>Multi-Stack Control Matrices</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Technology Stacks{" "}
                <span className="text-brand-gradient">Suite</span>
              </h1>

              <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Explore the 5 verified iValue CoE Technology Stack control matrices across Security Operations Center (SoC), IAM, Endpoint, Cloud Security, and Application Security — aligned to Indian and global regulatory frameworks.
              </p>

              {/* Real Computed Counts */}
              <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="rounded-xl border border-slate-200/90 bg-white/85 p-4 shadow-xs backdrop-blur-md dark:border-sky-400/15 dark:bg-[#0b1430]/80">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Tech Domains
                  </div>
                  <div className="mt-1 font-display text-2xl font-black text-slate-900 dark:text-white">
                    {TECHNOLOGY_DOMAINS.length}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    SoC to AppSec
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-white/85 p-4 shadow-xs backdrop-blur-md dark:border-sky-400/15 dark:bg-[#0b1430]/80">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Mapped Controls
                  </div>
                  <div className="mt-1 font-display text-2xl font-black text-indigo-600 dark:text-sky-400">
                    {TECHNOLOGY_TOTAL_CONTROLS}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Verified matrix rows
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-white/85 p-4 shadow-xs backdrop-blur-md dark:border-sky-400/15 dark:bg-[#0b1430]/80">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Frameworks
                  </div>
                  <div className="mt-1 font-display text-2xl font-black text-slate-900 dark:text-white">
                    {TECHNOLOGY_FRAMEWORKS.length}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    CERT-In, RBI, SEBI & more
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-white/85 p-4 shadow-xs backdrop-blur-md dark:border-sky-400/15 dark:bg-[#0b1430]/80">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Linked Tools
                  </div>
                  <div className="mt-1 font-display text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    {uniqueCalculators + uniqueMultipliers}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Calculators & Multipliers
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Matrix Section (verified controls table uses FocusGlideSection glass/blur transition internally — no outer double-wrap) */}
        <div className="mx-auto max-w-7xl px-6 sm:px-10 mt-10">
          <TechnologyStackMatrix />
        </div>

        {/* Transition: ThermalHazeSection (Soft) — Executive ROI calculators & vertical suite navigation banner */}
        <ThermalHazeSection className="mx-auto max-w-7xl px-6 sm:px-10 mt-16">
          <div className="relative overflow-hidden rounded-3xl bg-brand-gradient p-8 sm:p-12 text-white shadow-xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-grid opacity-45"
            />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  Quantify ROI & Explore Industry Vertical Control Matrices
                </h2>
                <p className="mt-3 text-sky-100/90 text-sm sm:text-base leading-relaxed">
                  Model business value across our interactive ROI Calculators and Revenue Multipliers, or switch to the Vertical Stacks Suite for sector-specific compliance frameworks.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <Link
                  href="/calculator"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#071a5c] shadow-md transition-all hover:bg-sky-50"
                >
                  <Calculator className="size-4" aria-hidden="true" />
                  <span>ROI Calculators Hub</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/vertical-stacks"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition-all hover:bg-white/20"
                >
                  <TrendingUp className="size-4" aria-hidden="true" />
                  <span>Explore Vertical Stacks Suite</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </ThermalHazeSection>
      </main>

      <Footer />
    </div>
  );
}
