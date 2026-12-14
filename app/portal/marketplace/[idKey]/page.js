"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import {
  ArrowLeft,
  Info,
  Headphones,
  PlayCircle,
  KeyRound,
  AlertCircle,
  RefreshCw
} from "lucide-react";

function DetailOemLogo({ logoUrl, oem }) {
  const [failed, setFailed] = useState(false);

  if (!logoUrl || failed) {
    return (
      <span className="font-display text-lg font-extrabold text-neutral-900 text-center px-2">
        {oem || "OEM"}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoUrl}
      alt={oem || "OEM Logo"}
      className="max-h-14 max-w-full object-contain"
      onError={() => setFailed(true)}
    />
  );
}

export default function OemPartnerDetailPage() {
  const params = useParams();
  const rawIdKey = Array.isArray(params?.idKey) ? params.idKey[0] : params?.idKey || "";

  const [solution, setSolution] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [backHref, setBackHref] = useState("/portal/marketplace#oem-partners");

  useEffect(() => {
    let active = true;
    if (typeof window !== "undefined") {
      const from = new URLSearchParams(window.location.search).get("from");
      if (from === "stacks") {
        Promise.resolve().then(() => {
          if (active) setBackHref("/portal/marketplace#solutions-stack");
        });
      }
    }
    return () => {
      active = false;
    };
  }, []);

  const fetchSolution = useCallback(
    async (signal) => {
      if (!rawIdKey) {
        setLoading(false);
        setErrorMessage("Missing OEM partner identifier.");
        return;
      }

      setLoading(true);
      setErrorMessage("");

      try {
        const res = await fetch(
          `/api/marketplace/content/${encodeURIComponent(rawIdKey)}`,
          {
            method: "GET",
            cache: "no-store",
            signal
          }
        );
        const data = await res.json();

        if (!res.ok || !data?.success || !data?.solution) {
          throw new Error(data?.message || "OEM solution not found.");
        }

        setSolution(data.solution);
      } catch (err) {
        if (err?.name === "AbortError") return;
        setSolution(null);
        setErrorMessage(err?.message || "Unable to load OEM solution from database.");
      } finally {
        setLoading(false);
      }
    },
    [rawIdKey]
  );

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        fetchSolution(controller.signal);
      }
    });
    return () => controller.abort();
  }, [fetchSolution]);

  const videos = Array.isArray(solution?.videos) ? solution.videos : [];
  const showHeadSubtitle =
    Boolean(solution?.head) &&
    solution.head.toLowerCase() !== String(solution?.oem || "").toLowerCase();
  const isLaunchingSoon =
    String(solution?.comingSoon || "").trim().toLowerCase() === "yes";
  const requestAccessHref =
    solution?.id && solution?.idKey
      ? `/request-access?c=${encodeURIComponent(String(solution.id))}&contentKey=${encodeURIComponent(solution.idKey)}`
      : solution?.idKey
        ? `/request-access?contentKey=${encodeURIComponent(solution.idKey)}`
        : "/request-access";

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
      <Navbar />

      <main className="flex-1 py-10 md:py-16">
        <div className="mx-auto max-w-6xl px-6 sm:px-10">
          {/* Top Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-neutral-200/80 dark:border-white/10 text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/"
                className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors"
              >
                Home
              </Link>
              <span>/</span>
              <Link
                href={backHref}
                className="hover:text-indigo-600 dark:hover:text-sky-400 transition-colors"
              >
                Marketplace
              </Link>
              {solution?.oem && (
                <>
                  <span>/</span>
                  <span className="text-neutral-900 dark:text-white font-semibold">
                    {solution.oem}
                    {showHeadSubtitle ? ` - ${solution.head}` : ""}
                  </span>
                </>
              )}
            </div>

            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-indigo-500 hover:text-indigo-700 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 transition-all shadow-2xs"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to Marketplace</span>
            </Link>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="mt-8 space-y-6">
              <div className="h-44 animate-pulse rounded-3xl border border-neutral-200/80 bg-white/80 dark:border-white/10 dark:bg-neutral-900/70" />
              <div className="h-96 animate-pulse rounded-3xl border border-neutral-200/80 bg-white/80 dark:border-white/10 dark:bg-neutral-900/70" />
            </div>
          ) : errorMessage || !solution ? (
            /* Error / Not Found State (No local fallback) */
            <div className="mt-10 rounded-3xl border border-red-200/80 bg-red-50/70 p-10 text-center dark:border-red-500/20 dark:bg-red-950/20">
              <AlertCircle className="mx-auto size-9 text-red-600 dark:text-red-400" />
              <p className="mt-4 text-sm font-semibold text-neutral-900 dark:text-white">
                {errorMessage || "OEM solution not found."}
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fetchSolution()}
                  className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-indigo-500 hover:text-indigo-700 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 transition-all cursor-pointer"
                >
                  <RefreshCw className="size-3.5" />
                  <span>Retry</span>
                </button>
                <Link
                  href="/portal/marketplace#oem-partners"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-all"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Return to Marketplace</span>
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* Hero Header Card (Counterpart .ovw-hero-card layout: oemImage, oem, headDetails) */}
              <section className="mt-8 rounded-2xl sm:rounded-3xl border border-neutral-200/90 bg-white/95 p-6 sm:p-8 md:p-10 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/90">
                <div className="flex flex-col md:flex-row items-start md:items-center gap-6 md:gap-8">
                  {/* OEM Image (`content.oemImage`) */}
                  <div className="flex h-24 w-full sm:w-44 shrink-0 items-center justify-center rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-sm dark:border-white/15">
                    <DetailOemLogo logoUrl={solution.logoUrl} oem={solution.oem} />
                  </div>

                  {/* OEM Name (`content.oem`), Solution Heading (`content.head`), & Description (`content.headDetails`) */}
                  <div className="flex-1 min-w-0">
                    <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
                      {solution.oem}
                    </h1>

                    {showHeadSubtitle && (
                      <h2 className="mt-1 font-display text-base sm:text-lg font-bold text-indigo-700 dark:text-sky-400">
                        {solution.head}
                      </h2>
                    )}

                    {solution.headDetails && (
                      <p className="mt-3 font-sans text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
                        {solution.headDetails}
                      </p>
                    )}

                    <div className="mt-5">
                      {isLaunchingSoon ? (
                        <div>
                          <button
                            type="button"
                            disabled
                            aria-disabled="true"
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-200/90 px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-500 shadow-none cursor-not-allowed opacity-75 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-400"
                          >
                            <KeyRound className="size-4" />
                            <span>Request Access</span>
                          </button>
                          <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                            Product launching soon
                          </p>
                        </div>
                      ) : (
                        <Link
                          href={requestAccessHref}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:brightness-110 active:scale-[0.99] transition-all"
                        >
                          <KeyRound className="size-4" />
                          <span>Request Access</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </section>

              {/* Top Mini-Section Nav Pane & Content Card (Counterpart .ovw-tabs-card: Overview | Support | Videos) */}
              <section className="mt-8 rounded-2xl sm:rounded-3xl border border-neutral-200/90 bg-white/95 p-5 sm:p-8 shadow-md backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/90">
                {/* Tab Bar */}
                <div
                  role="tablist"
                  aria-label="OEM solution sections"
                  className="flex flex-wrap items-center gap-2 pb-5 border-b border-neutral-200/80 dark:border-white/10"
                >
                  <button
                    type="button"
                    role="tab"
                    id="tab-overview"
                    aria-selected={activeTab === "overview"}
                    aria-controls="panel-overview"
                    onClick={() => setActiveTab("overview")}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      activeTab === "overview"
                        ? "bg-brand-gradient text-white shadow-md shadow-indigo-600/20"
                        : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                    }`}
                  >
                    <Info className="size-4" />
                    <span>Overview</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    id="tab-support"
                    aria-selected={activeTab === "support"}
                    aria-controls="panel-support"
                    onClick={() => setActiveTab("support")}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      activeTab === "support"
                        ? "bg-brand-gradient text-white shadow-md shadow-indigo-600/20"
                        : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                    }`}
                  >
                    <Headphones className="size-4" />
                    <span>Support</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    id="tab-videos"
                    aria-selected={activeTab === "videos"}
                    aria-controls="panel-videos"
                    onClick={() => setActiveTab("videos")}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      activeTab === "videos"
                        ? "bg-brand-gradient text-white shadow-md shadow-indigo-600/20"
                        : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
                    }`}
                  >
                    <PlayCircle className="size-4" />
                    <span>Videos</span>
                    {videos.length > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${
                          activeTab === "videos"
                            ? "bg-white/20 text-white dark:bg-black/20 dark:text-black"
                            : "bg-neutral-200/80 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200"
                        }`}
                      >
                        {videos.length}
                      </span>
                    )}
                  </button>
                </div>

                {/* Panel 1: Overview (`content.overView`) */}
                {activeTab === "overview" && (
                  <div
                    role="tabpanel"
                    id="panel-overview"
                    aria-labelledby="tab-overview"
                    className="pt-6"
                  >
                    <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-900 dark:text-white mb-5">
                      Product Overview
                    </h3>

                    {solution.overview ? (
                      <div
                        className="oem-db-html overflow-x-auto text-sm leading-relaxed text-neutral-700 dark:text-neutral-200"
                        dangerouslySetInnerHTML={{ __html: solution.overview }}
                      />
                    ) : (
                      <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        No overview information available.
                      </p>
                    )}
                  </div>
                )}

                {/* Panel 2: Support (`content.supportContent`) */}
                {activeTab === "support" && (
                  <div
                    role="tabpanel"
                    id="panel-support"
                    aria-labelledby="tab-support"
                    className="pt-6"
                  >
                    <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-900 dark:text-white mb-5">
                      Support Information
                    </h3>

                    {solution.supportContent ? (
                      <div
                        className="oem-db-html rounded-2xl border border-neutral-200/80 bg-neutral-50/70 dark:border-white/10 dark:bg-neutral-800/50 p-5 sm:p-6 overflow-x-auto text-sm leading-relaxed text-neutral-700 dark:text-neutral-200"
                        dangerouslySetInnerHTML={{ __html: solution.supportContent }}
                      />
                    ) : (
                      <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        No support information available.
                      </p>
                    )}
                  </div>
                )}

                {/* Panel 3: Videos (`ytvideos` joined on `contentIdKey = content.idKey`) */}
                {activeTab === "videos" && (
                  <div
                    role="tabpanel"
                    id="panel-videos"
                    aria-labelledby="tab-videos"
                    className="pt-6"
                  >
                    <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-900 dark:text-white mb-5">
                      Video Library
                    </h3>

                    {videos.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {videos.map((video, vIdx) => (
                          <div
                            key={`${video.id}-${vIdx}`}
                            className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-neutral-950 shadow-sm dark:border-white/10"
                          >
                            <div className="relative aspect-video w-full">
                              <iframe
                                src={video.embedUrl}
                                title={`${solution.oem} video ${vIdx + 1}`}
                                loading="lazy"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                allowFullScreen
                                className="absolute inset-0 h-full w-full border-0"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-neutral-500 dark:text-neutral-400">
                        No videos available.
                      </p>
                    )}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>

      {/* Scoped Theme-Safe Normalization for DB-Stored Rich HTML (`overView` & `supportContent`) */}
      <style jsx global>{`
        .oem-db-html h1,
        .oem-db-html h2,
        .oem-db-html h3,
        .oem-db-html h4,
        .oem-db-html h5,
        .oem-db-html h6 {
          font-weight: 700;
          margin-top: 1.25rem;
          margin-bottom: 0.65rem;
          line-height: 1.35;
          color: #171717 !important;
        }
        .oem-db-html h1 { font-size: 1.375rem; }
        .oem-db-html h2 { font-size: 1.2rem; }
        .oem-db-html h3,
        .oem-db-html h4 { font-size: 1.05rem; }
        .oem-db-html p,
        .oem-db-html li,
        .oem-db-html span,
        .oem-db-html div,
        .oem-db-html td,
        .oem-db-html th {
          color: #404040 !important;
          background-color: transparent !important;
        }
        .oem-db-html strong,
        .oem-db-html b {
          color: #171717 !important;
        }
        .oem-db-html a {
          color: #0a50b3 !important;
          text-decoration: underline;
        }
        .oem-db-html p {
          margin-bottom: 0.75rem;
        }
        .oem-db-html ul,
        .oem-db-html ol {
          padding-left: 1.4rem;
          margin-bottom: 0.85rem;
          list-style-type: disc;
        }
        .oem-db-html ol {
          list-style-type: decimal;
        }
        .oem-db-html li {
          margin-bottom: 0.35rem;
        }
        .oem-db-html hr {
          margin: 1.25rem 0;
          border-color: rgba(163, 163, 163, 0.3);
        }
        .oem-db-html img {
          max-width: 100%;
          height: auto;
          border-radius: 0.75rem;
          margin: 1rem auto;
          border: 1px solid rgba(212, 212, 212, 0.7);
        }
        .oem-db-html {
          max-width: 100%;
          overflow-wrap: anywhere;
        }
        .oem-db-html * {
          max-width: 100%;
        }
        .oem-db-html table {
          display: block;
          overflow-x: auto;
          width: 100%;
          border-collapse: collapse;
          margin: 1rem 0;
        }
        .oem-db-html td,
        .oem-db-html th {
          border: 1px solid rgba(212, 212, 212, 0.7);
          padding: 0.5rem 0.75rem;
        }

        .dark .oem-db-html h1,
        .dark .oem-db-html h2,
        .dark .oem-db-html h3,
        .dark .oem-db-html h4,
        .dark .oem-db-html h5,
        .dark .oem-db-html h6,
        .dark .oem-db-html strong,
        .dark .oem-db-html b {
          color: #ffffff !important;
        }
        .dark .oem-db-html p,
        .dark .oem-db-html li,
        .dark .oem-db-html span,
        .dark .oem-db-html div,
        .dark .oem-db-html td,
        .dark .oem-db-html th {
          color: #d4d4d4 !important;
        }
        .dark .oem-db-html a {
          color: #2bc9fb !important;
        }
        .dark .oem-db-html img {
          border-color: rgba(255, 255, 255, 0.12);
        }
        .dark .oem-db-html td,
        .dark .oem-db-html th {
          border-color: rgba(255, 255, 255, 0.12);
        }
      `}</style>

      <Footer />
    </div>
  );
}
