import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { IValueEmblem } from "@/components/ui/ivalue-logo";
import { oemPageContent } from "@/data/oem-intro-content";
import {
  ChevronBladeSection,
  DualGateLaserSection,
  EditorialMaskSection,
  FocusGlideSection,
  RadialApertureSection,
  SmokyMistSection,
  ThermalHazeSection
} from "@/components/ui/section-transitions";
import {
  ArrowDown,
  ArrowRight,
  BookOpenCheck,
  Boxes,
  Briefcase,
  Building2,
  Compass,
  Cpu,
  Layers,
  Network,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Zap
} from "lucide-react";

export const metadata = {
  title: oemPageContent.meta.title,
  description: oemPageContent.meta.description
};

const ICON_MAP = {
  Zap,
  SlidersHorizontal,
  Layers,
  Trophy,
  Compass,
  Cpu,
  ShieldCheck,
  Building2,
  Network,
  Boxes,
  Briefcase,
  BookOpenCheck
};

function SectionIcon({ name, className = "size-5 text-indigo-600 dark:text-sky-400" }) {
  const Icon = ICON_MAP[name] || Layers;
  return <Icon className={className} aria-hidden="true" />;
}

export default function OemPage() {
  const {
    hero,
    benefits,
    flow,
    cocreation,
    kpis,
    priceWars,
    onboarding,
    finalCta
  } = oemPageContent;

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
      <Navbar />

      <main className="flex-1">
        {/* 1. Hero Section (#oem-hero) */}
        <section
          id={hero.id}
          className="relative overflow-hidden pt-14 pb-16 sm:pt-20 sm:pb-24"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-80 w-[44rem] max-w-full rounded-full bg-indigo-500/10 blur-3xl dark:bg-sky-500/12"
          />

          <div className="relative mx-auto max-w-5xl px-6 sm:px-10 text-center">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-indigo-200/90 bg-white/85 px-4 py-1.5 text-xs font-semibold tracking-wide text-indigo-700 shadow-xs backdrop-blur-md dark:border-sky-400/25 dark:bg-[#0b1430]/80 dark:text-sky-300">
              <IValueEmblem className="size-4" />
              <span>{hero.eyebrow}</span>
            </div>

            <h1 className="mt-6 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.35rem] lg:leading-[1.1] dark:text-white">
              {hero.title}
            </h1>

            <p className="mt-6 mx-auto max-w-3xl font-sans text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              {hero.description}
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                href={hero.primaryCta.href}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-brand-gradient px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition-all hover:brightness-110 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
              >
                <span>{hero.primaryCta.label}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>

              <a
                href={hero.secondaryCta.href}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300/90 bg-white/85 px-6 py-3.5 text-sm font-bold text-slate-800 shadow-xs backdrop-blur-md transition-all hover:border-indigo-400/60 hover:bg-indigo-50/70 hover:text-indigo-700 dark:border-sky-400/25 dark:bg-[#0b1430]/80 dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#101d42]"
              >
                <span>{hero.secondaryCta.label}</span>
                <ArrowDown className="size-4 text-indigo-600 dark:text-sky-400" aria-hidden="true" />
              </a>
            </div>

            <p className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-indigo-700 dark:text-sky-300">
              <span aria-hidden="true">•</span>
              <span>{hero.subline}</span>
            </p>
          </div>
        </section>

        {/* Transition: FocusGlideSection (Soft) — Executive OEM benefits summary */}
        <FocusGlideSection>
        {/* 2. What's in It for OEMs (#oem-benefits) */}
        <section
          id={benefits.id}
          className="scroll-mt-24 py-14 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {benefits.title}
              </h2>
              <p className="mt-3 font-sans text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {benefits.subtitle}
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-6">
              {benefits.items.map((item, idx) => (
                <article
                  key={item.id}
                  className={`group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/85 p-6 sm:p-7 shadow-xs backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-400/50 hover:shadow-md dark:border-sky-400/15 dark:bg-[#0b1430]/80 dark:hover:border-sky-400/40 ${
                    idx < 3 ? "md:col-span-2" : "md:col-span-3"
                  }`}
                >
                  <div className="absolute inset-x-0 top-0 h-0.5 bg-brand-gradient opacity-50 transition-opacity group-hover:opacity-100" />
                  <div className="flex size-11 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50/90 dark:border-sky-400/20 dark:bg-sky-500/12">
                    <SectionIcon name={item.icon} />
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 font-sans text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
        </FocusGlideSection>

        {/* Transition: ChevronBladeSection (Sharp) — OEM Partner ecosystem impact flow */}
        <ChevronBladeSection>
        {/* 3. How iValue CoE Multiplies OEM Impact (#oem-flow) */}
        <section id={flow.id} className="py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {flow.title}
              </h2>
            </div>

            <div className="mt-10 flex flex-col items-stretch gap-4 lg:flex-row lg:items-stretch lg:gap-4">
              {flow.stages.map((stage, idx) => {
                const isCenter = idx === 1;
                return (
                  <React.Fragment key={stage.id}>
                    <article
                      className={`relative flex-1 rounded-2xl border p-6 sm:p-7 backdrop-blur-md transition-all duration-300 ${
                        isCenter
                          ? "border-indigo-400/60 bg-gradient-to-br from-indigo-50/90 via-white/95 to-sky-50/85 shadow-md ring-1 ring-indigo-500/15 dark:border-sky-400/40 dark:from-[#0a2a8a]/40 dark:via-[#0b1430]/90 dark:to-[#071a5c]/60 dark:ring-sky-400/15"
                          : "border-slate-200/90 bg-white/85 shadow-xs hover:border-indigo-400/45 dark:border-sky-400/15 dark:bg-[#0b1430]/80 dark:hover:border-sky-400/35"
                      }`}
                    >
                      <div className="flex size-11 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50/90 dark:border-sky-400/20 dark:bg-sky-500/12">
                        <SectionIcon name={stage.icon} />
                      </div>
                      <h3 className="mt-5 font-display text-xl font-extrabold text-slate-900 dark:text-white">
                        {stage.title}
                      </h3>
                      <p className="mt-1.5 font-sans text-sm font-semibold text-indigo-700 dark:text-sky-400">
                        {stage.subtitle}
                      </p>
                      <p className="mt-2.5 font-sans text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {stage.description}
                      </p>
                    </article>

                    {idx < flow.stages.length - 1 && (
                      <div
                        aria-hidden="true"
                        className="flex shrink-0 items-center justify-center py-1 lg:py-0"
                      >
                        <div className="flex size-9 items-center justify-center rounded-full border border-indigo-200/80 bg-white/90 text-indigo-600 shadow-xs dark:border-sky-400/25 dark:bg-[#0b1430]/90 dark:text-sky-400">
                          <ArrowRight className="hidden size-4 lg:block" />
                          <ArrowDown className="size-4 lg:hidden" />
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </section>
        </ChevronBladeSection>

        {/* Transition: ThermalHazeSection (Soft) — Joint engineering & reference architecture co-creation (alternates after ChevronBlade) */}
        <ThermalHazeSection>
        {/* 4. Built With OEMs. Scaled by iValue. (#oem-cocreation) */}
        <section id={cocreation.id} className="py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {cocreation.title}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {cocreation.items.map((item) => (
                <article
                  key={item.id}
                  className="group relative flex items-start gap-4 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/85 p-6 sm:p-7 shadow-xs backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-400/50 hover:shadow-md dark:border-sky-400/15 dark:bg-[#0b1430]/80 dark:hover:border-sky-400/40"
                >
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50/90 dark:border-sky-400/20 dark:bg-sky-500/12">
                    <SectionIcon name={item.icon} />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 font-sans text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        </ThermalHazeSection>

        {/* Transition: DualGateLaserSection (Sharp) — Directional Value Proposition KPIs */}
        <DualGateLaserSection>
        {/* 5. Value Proposition (#oem-kpis) */}
        <section id={kpis.id} className="py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {kpis.title}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {kpis.items.map((kpi, idx) => (
                <div
                  key={kpi.id}
                  className={`flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 bg-white/85 px-4 py-6 text-center shadow-xs backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-400/50 hover:shadow-md dark:border-sky-400/15 dark:bg-[#0b1430]/80 dark:hover:border-sky-400/40 ${
                    idx === kpis.items.length - 1 ? "col-span-2 sm:col-span-1" : ""
                  }`}
                >
                  <span
                    className={`inline-flex size-11 items-center justify-center rounded-full font-mono text-xl font-bold border ${
                      kpi.direction === "up"
                        ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300"
                    }`}
                  >
                    {kpi.symbol}
                  </span>
                  <p className="mt-4 font-display text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                    {kpi.label}
                  </p>
                </div>
              ))}
            </div>

            <p className="mt-7 text-center font-sans text-sm sm:text-base font-medium text-slate-600 dark:text-slate-300">
              {kpis.caption}
            </p>
          </div>
        </section>
        </DualGateLaserSection>

        {/* Transition: RadialApertureSection (Soft) — Focal value-over-discounts spotlight (alternates after DualGateLaser) */}
        <RadialApertureSection>
        {/* 6. Win on Value. Not Discounts. (#oem-price-wars) */}
        <section id={priceWars.id} className="py-10 sm:py-16">
          <div className="mx-auto max-w-5xl px-6 sm:px-10">
            <div className="relative overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-white/95 to-sky-50/85 p-8 sm:p-12 text-center shadow-sm backdrop-blur-md dark:border-sky-400/20 dark:from-[#0a2a8a]/35 dark:via-[#0b1430]/90 dark:to-[#071a5c]/60">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 size-64 rounded-full bg-indigo-500/10 blur-3xl dark:bg-sky-500/12"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-20 size-64 rounded-full bg-sky-500/10 blur-3xl dark:bg-indigo-600/12"
              />

              <div className="relative mx-auto max-w-3xl">
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {priceWars.title}
                </h2>
                <p className="mt-4 font-sans text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300">
                  {priceWars.description}
                </p>
              </div>
            </div>
          </div>
        </section>
        </RadialApertureSection>

        {/* Transition: EditorialMaskSection (Sharp) — Step-by-step OEM onboarding journey */}
        <EditorialMaskSection>
        {/* 7. OEM Onboarding Journey (#oem-onboarding) */}
        <section id={onboarding.id} className="py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {onboarding.title}
              </h2>
            </div>

            <div className="relative mt-10">
              {/* Subtle horizontal connector line on desktop */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden lg:block absolute top-9 left-8 right-8 h-px bg-gradient-to-r from-indigo-300/70 via-sky-400/70 to-indigo-300/70 dark:from-sky-500/30 dark:via-sky-400/50 dark:to-sky-500/30"
              />

              <ol className="relative grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {onboarding.steps.map((item) => (
                  <li
                    key={item.step}
                    className="flex flex-col items-center rounded-2xl border border-slate-200/90 bg-white/85 px-4 py-6 text-center shadow-xs backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-indigo-400/50 hover:shadow-md dark:border-sky-400/15 dark:bg-[#0b1430]/80 dark:hover:border-sky-400/40"
                  >
                    <span className="flex size-10 items-center justify-center rounded-full bg-brand-gradient font-mono text-sm font-bold text-white shadow-sm shadow-indigo-600/25">
                      {item.step}
                    </span>
                    <span className="mt-4 font-display text-base font-bold text-slate-900 dark:text-white">
                      {item.label}
                    </span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-9 flex justify-center">
              <Link
                href={onboarding.cta.href}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-gradient px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition-all hover:brightness-110 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
              >
                <span>{onboarding.cta.label}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
        </EditorialMaskSection>

        {/* Transition: SmokyMistSection (Soft) — Final partnership & strategy session CTA (alternates after EditorialMask) */}
        <SmokyMistSection>
        {/* 8. Final CTA (#oem-final-cta) */}
        <section id={finalCta.id} className="pt-8 pb-20 sm:pt-12 sm:pb-24">
          <div className="mx-auto max-w-6xl px-6 sm:px-10">
            <div className="relative overflow-hidden rounded-3xl bg-brand-gradient p-8 sm:p-14 md:p-16 text-center shadow-xl">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-grid opacity-45"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-sky-300/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-indigo-950/40 blur-3xl"
              />

              <div className="relative mx-auto max-w-4xl">
                <h2 className="font-display text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
                  {finalCta.title}
                </h2>

                <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                  <Link
                    href={finalCta.primaryCta.href}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#071a5c] shadow-md transition-all hover:bg-sky-50 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <span>{finalCta.primaryCta.label}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>

                  <Link
                    href={finalCta.secondaryCta.href}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition-all hover:bg-white/20 hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <span>{finalCta.secondaryCta.label}</span>
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
        </SmokyMistSection>
      </main>

      <Footer />
    </div>
  );
}
