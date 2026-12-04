import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { VerticalStackMatrix } from "@/components/stacks/vertical-stack-matrix";
import { ThermalHazeSection } from "@/components/ui/section-transitions";
import {
  VERTICAL_DOMAINS,
  VERTICAL_TOTAL_CONTROLS,
  REGULATORY_STANDARDS,
  ADDITIONAL_SECTOR_MULTIPLIERS
} from "@/data/vertical-stacks-data";
import {
  ArrowRight,
  Building2,
  Calculator,
  ChevronRight,
  Layers
} from "lucide-react";

export const metadata = {
  title: "Vertical Stacks Suite | iValue Center of Excellence (CoE)",
  description:
    "Explore verified industry security control matrices across BFSI, Manufacturing, Energy & Power, Insurance, Enterprise, Pharma, Digital Natives, and Fintech."
};

export default function VerticalStacksPage() {
  const uniqueFrameworks = REGULATORY_STANDARDS.filter((s) => s !== "All").length;
  const uniqueTools = new Set([
    ...VERTICAL_DOMAINS.flatMap((d) => [
      ...d.relatedCalculators.map((c) => c.href),
      ...d.relatedMultipliers.map((m) => m.href)
    ]),
    ...ADDITIONAL_SECTOR_MULTIPLIERS.map((m) => m.href)
  ]).size;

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
                Vertical Stacks Suite
              </span>
            </nav>

            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/90 bg-white/85 px-3.5 py-1 text-xs font-bold text-indigo-700 shadow-xs backdrop-blur-md dark:border-sky-400/25 dark:bg-[#0b1430]/80 dark:text-sky-300 mb-4">
                <Building2 className="size-3.5 text-indigo-600 dark:text-sky-400" aria-hidden="true" />
                <span>Industry Control Matrices</span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Vertical Stacks{" "}
                <span className="text-brand-gradient">Suite</span>
              </h1>

              <p className="mt-4 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Explore all 8 verified iValue CoE Vertical Industry control matrices across BFSI, Manufacturing, Energy & Power, Insurance, Enterprise, Pharma, Digital Natives, and Fintech — mapped to industry regulations, OEM tools, ROI Calculators, and Revenue Multipliers.
              </p>

              {/* Real Computed Counts */}
              <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                <div className="rounded-xl border border-slate-200/90 bg-white/85 p-4 shadow-xs backdrop-blur-md dark:border-sky-400/15 dark:bg-[#0b1430]/80">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Verticals
                  </div>
                  <div className="mt-1 font-display text-2xl font-black text-slate-900 dark:text-white">
                    {VERTICAL_DOMAINS.length}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    BFSI to Fintech
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-white/85 p-4 shadow-xs backdrop-blur-md dark:border-sky-400/15 dark:bg-[#0b1430]/80">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Mapped Controls
                  </div>
                  <div className="mt-1 font-display text-2xl font-black text-indigo-600 dark:text-sky-400">
                    {VERTICAL_TOTAL_CONTROLS}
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
                    {uniqueFrameworks}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    RBI, SEBI, IRDAI, GxP & more
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200/90 bg-white/85 p-4 shadow-xs backdrop-blur-md dark:border-sky-400/15 dark:bg-[#0b1430]/80">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Linked Tools
                  </div>
                  <div className="mt-1 font-display text-2xl font-black text-emerald-600 dark:text-emerald-400">
                    {uniqueTools}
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
          <VerticalStackMatrix />
        </div>

        {/* Transition: ThermalHazeSection (Soft) — Executive ROI calculators & technology suite navigation banner */}
        <ThermalHazeSection className="mx-auto max-w-7xl px-6 sm:px-10 mt-16">
          <div className="relative overflow-hidden rounded-3xl bg-brand-gradient p-8 sm:p-12 text-white shadow-xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-grid opacity-45"
            />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  Explore ROI Calculators & Technology Stack Matrices
                </h2>
                <p className="mt-3 text-sky-100/90 text-sm sm:text-base leading-relaxed">
                  Model financial outcomes across our 7 interactive ROI Calculators, or inspect core security domains in the Technology Stacks Suite.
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
                  href="/technology-stacks"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition-all hover:bg-white/20"
                >
                  <Layers className="size-4" aria-hidden="true" />
                  <span>Explore Technology Stacks Suite</span>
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
