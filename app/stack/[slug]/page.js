import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { IValueEmblem } from "@/components/ui/ivalue-logo";
import { OemImage } from "@/components/ui/oem-image";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";
import { stackControlsData } from "@/data/stack-controls";
import { solutionStacks } from "@/data/stacks";
import { FocusGlideSection } from "@/components/ui/section-transitions";
import { ControlsPdfButton } from "@/components/stacks/controls-pdf-button";
import {
  ArrowRight,
  Calculator,
  Check,
  ChevronLeft,
  FileCheck2,
  Layers,
  Minus,
  TrendingUp
} from "lucide-react";

function findVerifiedStack(slug) {
  if (!slug) return null;
  if (stackControlsData[slug]) return stackControlsData[slug];
  const lower = slug.toLowerCase();
  const matchedKey = Object.keys(stackControlsData).find(
    (k) => k.toLowerCase() === lower
  );
  return matchedKey ? stackControlsData[matchedKey] : null;
}

export async function generateStaticParams() {
  const customSlugs = Object.keys(stackControlsData).map((slug) => ({ slug }));
  const seen = new Set(customSlugs.map((s) => s.slug.toLowerCase()));
  const dataSlugs = solutionStacks
    .filter((s) => s.id && !seen.has(s.id.toLowerCase()))
    .map((s) => ({ slug: s.id }));
  return [...customSlugs, ...dataSlugs];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const verified = findVerifiedStack(slug);
  if (verified) {
    return {
      title: `${verified.title} | iValue Center of Excellence`,
      description: verified.overview || verified.title
    };
  }
  const fallback = solutionStacks.find(
    (s) => s.id === slug || s.id?.toLowerCase() === slug?.toLowerCase()
  );
  if (fallback) {
    return {
      title: `${fallback.title} | iValue Center of Excellence`,
      description: fallback.description
    };
  }
  return {
    title: "Stack Controls | iValue Center of Excellence"
  };
}

function renderMatrixCell(value, colHeader, colIdx) {
  const trimmed = (value || "").trim();

  if (trimmed === "✅") {
    return (
      <span
        className="inline-flex size-6 items-center justify-center rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-500/15 dark:text-emerald-300"
        title={`${colHeader}: Mapped`}
        aria-label="Mapped"
      >
        <Check className="size-3.5" aria-hidden="true" />
      </span>
    );
  }

  if (trimmed === "⬜" || trimmed === "") {
    return (
      <span
        className="inline-flex size-6 items-center justify-center rounded-full text-slate-300 dark:text-slate-600"
        title={`${colHeader}: Not applicable`}
        aria-label="Not applicable"
      >
        <Minus className="size-3.5" aria-hidden="true" />
      </span>
    );
  }

  if (colIdx === 0) {
    return (
      <span className="font-mono text-[11px] font-bold text-indigo-700 dark:text-sky-400">
        {trimmed}
      </span>
    );
  }

  const headerLower = (colHeader || "").toLowerCase();
  if (headerLower.includes("control area")) {
    return (
      <span className="font-semibold text-slate-900 dark:text-white">
        {trimmed}
      </span>
    );
  }

  if (
    headerLower.includes("oem") ||
    headerLower.includes("stack required") ||
    headerLower.includes("tools")
  ) {
    return (
      <span className="inline-block rounded-lg border border-indigo-200/80 bg-indigo-50/80 px-2.5 py-1 text-[11px] font-semibold text-indigo-800 dark:border-sky-400/20 dark:bg-sky-500/12 dark:text-sky-200">
        {trimmed}
      </span>
    );
  }

  if (headerLower.includes("domain") || headerLower.includes("technology")) {
    return (
      <span className="inline-block rounded-md border border-slate-200/80 bg-slate-100/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
        {trimmed}
      </span>
    );
  }

  return (
    <span className="text-slate-600 dark:text-slate-300 leading-relaxed">
      {trimmed}
    </span>
  );
}

export default async function StackControlsPage({ params }) {
  const { slug } = await params;

  // 1. Prioritize verified counterpart Multi-Stack Control Matrices (13 Technology & Vertical stacks)
  const verifiedStack = findVerifiedStack(slug);

  if (verifiedStack) {
    const isVertical = verifiedStack.category === "Vertical Industry Stack";
    const suiteHref = isVertical ? "/vertical-stacks" : "/technology-stacks";
    const suiteLabel = isVertical
      ? "Vertical Stacks Suite"
      : "Technology Stacks Suite";

    const allActions = [
      ...verifiedStack.relatedCalculators.map((item) => ({
        ...item,
        kind: "calculator"
      })),
      ...verifiedStack.relatedMultipliers.map((item) => ({
        ...item,
        kind: "multiplier"
      }))
    ];

    /* Both Technology & Vertical Stacks verified controls tables use calm glass/blur
       FocusGlideSection (zero clip-path so wide scrollable headers never clip). */
    const TableTransition = FocusGlideSection;

    return (
      <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
        <Navbar />

        <main className="flex-1 py-10 md:py-16">
          <div className="mx-auto max-w-7xl px-6 sm:px-10">
            {/* Breadcrumb */}
            <nav className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Link
                href="/"
                className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-sky-400 transition-colors"
              >
                <ChevronLeft className="size-3.5" aria-hidden="true" />
                <span>Home</span>
              </Link>
              <span>/</span>
              <Link
                href={suiteHref}
                className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors"
              >
                {suiteLabel}
              </Link>
              <span>/</span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {verifiedStack.shortTitle}
              </span>
            </nav>

            {/* Hero Header + Related Calculators & Multipliers Panel */}
            <div className="mt-8 grid grid-cols-1 gap-8 pb-10 border-b border-slate-200/80 dark:border-sky-400/15 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/90 bg-white/85 px-3.5 py-1 text-xs font-semibold text-indigo-700 shadow-xs backdrop-blur-md dark:border-sky-400/25 dark:bg-[#0b1430]/80 dark:text-sky-300">
                  <IValueEmblem className="size-3.5" />
                  <span>{verifiedStack.category}</span>
                </div>

                <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12] dark:text-white">
                  {verifiedStack.title}
                </h1>

                {verifiedStack.overview && (
                  <p className="mt-4 font-sans text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    {verifiedStack.overview}
                  </p>
                )}

                {verifiedStack.note && (
                  <p className="mt-3 inline-block rounded-lg border border-slate-200/80 bg-slate-100/75 px-3 py-1.5 font-sans text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                    {verifiedStack.note}
                  </p>
                )}

                {/* Primary Inline Action Buttons matching counterpart layout */}
                {allActions.length > 0 && (
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {allActions.slice(0, 2).map((action, idx) => (
                      <Link
                        key={action.href}
                        href={action.href}
                        className={
                          idx === 0
                            ? "inline-flex items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition-all hover:brightness-110 hover:-translate-y-0.5"
                            : "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300/90 bg-white/85 px-5 py-3 text-xs sm:text-sm font-bold text-slate-800 shadow-xs backdrop-blur-md transition-all hover:border-indigo-400/60 hover:bg-indigo-50/70 hover:text-indigo-700 dark:border-sky-400/25 dark:bg-[#0b1430]/80 dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:bg-[#101d42]"
                        }
                      >
                        {action.kind === "calculator" ? (
                          <Calculator className="size-4" aria-hidden="true" />
                        ) : (
                          <TrendingUp className="size-4" aria-hidden="true" />
                        )}
                        <span>{action.label}</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}

                {/* Computed Matrix Metadata Pills */}
                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-700 dark:border-sky-400/15 dark:bg-[#0b1430]/75 dark:text-slate-200">
                    <Layers className="size-3.5 text-indigo-600 dark:text-sky-400" aria-hidden="true" />
                    <span>{verifiedStack.rows.length} Controls Mapped</span>
                  </span>
                  {verifiedStack.frameworks.map((fw) => (
                    <span
                      key={fw}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/15 dark:text-emerald-300"
                    >
                      <FileCheck2 className="size-3" aria-hidden="true" />
                      <span>{fw}</span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Related Calculators & Revenue Multipliers Card (replaces removed Live Lab Access card) */}
              <aside className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white/90 p-6 shadow-md backdrop-blur-xl dark:border-sky-400/20 dark:bg-[#0b1430]/85">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200/80 dark:border-white/10">
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-sky-400">
                      Related Tools & Accelerators
                    </p>
                    <h2 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
                      Calculators & Revenue Multipliers
                    </h2>
                  </div>
                  <Link
                    href="/calculator"
                    className="shrink-0 text-[11px] font-bold text-indigo-700 hover:underline dark:text-sky-400"
                  >
                    All Calculators
                  </Link>
                </div>

                <div className="mt-4 space-y-3">
                  {allActions.map((action) => (
                    <Link
                      key={action.href}
                      href={action.href}
                      className="group block rounded-xl border border-slate-200/80 bg-slate-50/75 p-3.5 transition-all hover:border-indigo-400/60 hover:bg-indigo-50/50 hover:shadow-xs dark:border-sky-400/15 dark:bg-[#060d21]/60 dark:hover:border-sky-400/45 dark:hover:bg-[#101d42]/80"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 group-hover:text-indigo-700 dark:text-white dark:group-hover:text-sky-300">
                          {action.kind === "calculator" ? (
                            <Calculator
                              className="size-3.5 text-indigo-600 dark:text-sky-400 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <TrendingUp
                              className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>{action.label}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 shrink-0 rounded-full border border-slate-200/80 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
                          {action.kind === "calculator"
                            ? "ROI Calculator"
                            : "Multiplier"}
                          <ArrowRight
                            className="size-3 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                      {action.relatesTo && (
                        <p className="mt-1.5 font-sans text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                          {action.relatesTo}
                        </p>
                      )}
                    </Link>
                  ))}
                </div>
              </aside>
            </div>

            {/* Transition: FocusGlideSection (Glass/Blur) — subtle optical focus-in with zero header/table clipping */}
            <TableTransition className="mt-10">
            <section>
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {verifiedStack.title}
                  </h2>
                  <p className="mt-1 font-sans text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    Showing all {verifiedStack.rows.length} verified controls mapped to standards and OEM technologies.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Download PDF Action — exports current stack name & verified controls matrix */}
                  <ControlsPdfButton
                    title={verifiedStack.title}
                    suiteLabel={suiteLabel}
                    subtitle={verifiedStack.overview}
                    note={verifiedStack.note}
                    columns={verifiedStack.columns}
                    rows={verifiedStack.rows}
                    frameworks={verifiedStack.frameworks}
                  />
                  <Link
                    href={suiteHref}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 hover:underline dark:text-sky-400"
                  >
                    <span>Back to {suiteLabel}</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/88 shadow-sm backdrop-blur-xl dark:border-sky-400/20 dark:bg-[#0b1430]/82">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200/90 bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:border-sky-400/15 dark:bg-[#071a5c]/45 dark:text-slate-200">
                        {verifiedStack.columns.map((col, idx) => (
                          <th
                            key={idx}
                            className={`py-3.5 px-3.5 sm:px-4 whitespace-nowrap ${
                              verifiedStack.frameworks.includes(col)
                                ? "text-center"
                                : ""
                            }`}
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-xs font-sans">
                      {verifiedStack.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="hover:bg-indigo-50/40 dark:hover:bg-sky-500/5 transition-colors"
                        >
                          {verifiedStack.columns.map((col, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-3.5 px-3.5 sm:px-4 align-top ${
                                verifiedStack.frameworks.includes(col)
                                  ? "text-center whitespace-nowrap"
                                  : cIdx === 0
                                    ? "whitespace-nowrap"
                                    : "min-w-[140px]"
                              }`}
                            >
                              {renderMatrixCell(row[cIdx], col, cIdx)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
            </TableTransition>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  // 2. Fallback for generic solutionStacks slugs (no Live Lab Access card)
  const fromSolution = solutionStacks.find(
    (s) => s.id === slug || s.id?.toLowerCase() === slug?.toLowerCase()
  );

  if (!fromSolution) {
    notFound();
  }

  const stack = {
    slug: fromSolution.id,
    title: fromSolution.title,
    shortTitle: fromSolution.title,
    category: fromSolution.category || "Solution Stack",
    overview: fromSolution.overview || fromSolution.description || "",
    oems: (fromSolution.oems || []).map((o) => ({
      name: typeof o === "string" ? o : o.name,
      logo: typeof o === "string" ? null : o.logo
    })),
    controls: (fromSolution.controls || []).map((c, i) => ({
      id: typeof c === "object" && c.id ? c.id : String(i + 1),
      name: typeof c === "object" ? c.name || c.title : c,
      desc: typeof c === "object" && c.desc ? c.desc : ""
    }))
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
      <Navbar />

      <main className="flex-1 py-10 md:py-16">
        <div className="mx-auto max-w-7xl px-6 sm:px-10">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Link
              href="/"
              className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-sky-400 transition-colors"
            >
              <ChevronLeft className="size-3.5" aria-hidden="true" />
              <span>Home</span>
            </Link>
            <span>/</span>
            <Link
              href="/#values"
              className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors"
            >
              iValue Stacks
            </Link>
            <span>/</span>
            <span className="font-semibold text-slate-900 dark:text-white truncate">
              {stack.shortTitle}
            </span>
          </div>

          <div className="mt-8 pb-10 border-b border-slate-200/80 dark:border-sky-400/15">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200/90 bg-white/85 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:border-sky-400/25 dark:bg-[#0b1430]/80 dark:text-sky-300">
              <IValueEmblem className="size-3.5" />
              <span>{stack.category}</span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
              {stack.title}
            </h1>

            {stack.overview && (
              <p className="mt-4 max-w-3xl text-sm sm:text-base text-slate-600 dark:text-slate-300 font-sans leading-relaxed">
                {stack.overview}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/calculator"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-md transition-all hover:brightness-110"
              >
                <Calculator className="size-4" aria-hidden="true" />
                <span>Explore ROI Calculators</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/technology-stacks"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300/90 bg-white/85 px-5 py-3 text-xs sm:text-sm font-bold text-slate-800 transition-all hover:border-indigo-400/60 dark:border-sky-400/25 dark:bg-[#0b1430]/80 dark:text-slate-100"
              >
                <span>Technology Stacks Suite</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {stack.oems.length > 0 && (
            <section className="mt-12">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                OEM Ecosystem ({stack.oems.length})
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {stack.oems.map((oem, idx) => (
                  <Card
                    key={idx}
                    className="p-5 border border-slate-200/90 bg-white/90 dark:border-sky-400/15 dark:bg-[#0b1430]/80 shadow-xs"
                  >
                    <div className="flex h-14 w-full items-center justify-center rounded-xl bg-slate-100/90 dark:bg-white/95 p-2 border border-slate-200/50 dark:border-white/20">
                      <OemImage
                        src={oem.logo}
                        alt={oem.name}
                        className="max-h-9 max-w-[130px] object-contain"
                        placeholderClassName="h-9 w-full"
                      />
                    </div>
                    <CardTitle className="mt-3.5 text-sm font-bold text-slate-900 dark:text-white">
                      {oem.name}
                    </CardTitle>
                    <CardDescription className="mt-1 text-xs font-sans text-slate-500 dark:text-slate-400">
                      Integrated OEM Partner
                    </CardDescription>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {stack.controls.length > 0 && (
            <section className="mt-12">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Stack Controls
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                {stack.controls.map((control, idx) => (
                  <div
                    key={idx}
                    className="flex gap-4 rounded-xl border border-slate-200/80 bg-white/85 p-5 shadow-xs dark:border-sky-400/15 dark:bg-[#0b1430]/80"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 font-mono text-xs font-bold text-indigo-700 dark:bg-sky-500/15 dark:text-sky-400">
                      {control.id}
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {control.name}
                      </h3>
                      {control.desc && (
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 font-sans leading-relaxed">
                          {control.desc}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
