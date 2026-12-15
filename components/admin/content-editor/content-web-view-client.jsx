"use client";

/**
 * ============================================================================
 * Content Editor Marketplace Web View UI (Public Storefront View)
 * ============================================================================
 * Rendered by:
 *   - `app/dashboard/admin/content-editor/[id]/web-view/page.jsx`
 *     (data loaded & RBAC-verified in `lib/content-editor-server.js`)
 * What this file owns:
 *   - Top Marketplace Web View bar + `Edit` | `Preview` | `Web View` switcher
 *     + direct `Publish` button (`PATCH /api/admin/content-editor/[id]`)
 *   - Storefront layout mirroring `/portal/marketplace/[idKey]` (`Coming Soon`
 *     badge/CTA state, `Overview`, `Support`, and `Videos` tabs)
 * ============================================================================
 */

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Film,
  Globe,
  Headphones,
  Info,
  KeyRound,
  Loader2,
  Pencil,
  PlayCircle,
  Rocket,
  Tag,
} from "lucide-react";

function MarketplaceLogo({ logoUrl, oem }) {
  const [failed, setFailed] = useState(false);

  if (!logoUrl || failed) {
    return (
      <span className="font-display text-lg font-extrabold text-neutral-900 text-center px-2">
        {oem || "OEM"}
      </span>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={logoUrl}
      alt={oem || "OEM Logo"}
      className="max-h-14 max-w-full object-contain"
      onError={() => setFailed(true)}
    />
  );
}

export default function ContentWebViewClient({ record }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [status, setStatus] = useState(String(record.contentStatus || "draft").toLowerCase());
  const [publishing, setPublishing] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const ytVideos = Array.isArray(record.ytVideos) ? record.ytVideos : [];
  const cdnVideos = Array.isArray(record.cdnVideos) ? record.cdnVideos : [];
  const totalVideos = ytVideos.length + cdnVideos.length;

  const showHeadSubtitle =
    Boolean(record.head) &&
    record.head.toLowerCase() !== String(record.oem || "").toLowerCase();
  const isLaunchingSoon = String(record.comingSoon || "").trim().toLowerCase() === "yes";
  const canPublish = Boolean(record.readiness?.canPublish);

  const missingSections = [];
  if (!record.readiness?.hasBasic) missingSections.push("Basic details");
  if (!record.readiness?.hasOverview) missingSections.push("Overview");
  if (!record.readiness?.hasTags) missingSections.push("Tags");

  const statusLabel =
    status === "published" ? "Published" : status === "private" ? "Private" : "Draft";

  const handlePublish = async () => {
    if (!canPublish || publishing) return;
    setPublishing(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/content-editor/${record.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "publish", contentStatus: "published" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || `Publish failed (HTTP ${res.status}).`);
      }
      setStatus("published");
      setFeedback({ type: "success", text: "Content published to Marketplace." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "Unable to publish content right now.",
      });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-16">
      {/* Top Marketplace Web View Bar + Mode Switcher + Publish CTA */}
      <div className="rounded-2xl border border-neutral-200 bg-white/80 dark:border-white/10 dark:bg-black/40 px-5 py-4 backdrop-blur-sm">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <Link
              href="/dashboard/admin/content-editor"
              className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-300 dark:border-white/15 bg-white dark:bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>Catalog</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-[12px] bg-sky-600 text-white px-2.5 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider">
                <Globe className="size-3.5" />
                Marketplace Web View
              </span>
              <span className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-white">
                Status: {statusLabel}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Mode Switcher Tabs: Edit | Preview | Web View */}
            <div className="inline-flex items-center rounded-[12px] border border-neutral-200 bg-neutral-100/80 dark:border-white/15 dark:bg-[#161616] p-1">
              <Link
                href={`/dashboard/admin/content-editor/editor?id=${record.id}`}
                className="inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-white/80 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
              >
                <Pencil className="size-3.5" />
                <span>Edit</span>
              </Link>
              <Link
                href={`/dashboard/admin/content-editor/${record.id}/preview`}
                className="inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-white/80 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
              >
                <Eye className="size-3.5" />
                <span>Preview</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-[9px] bg-neutral-900 dark:bg-white px-3 py-1.5 text-xs font-semibold text-white dark:text-neutral-900 shadow-2xs">
                <Globe className="size-3.5" />
                <span>Web View</span>
              </span>
            </div>

            {/* Publish CTA (enabled when Basic details, Overview, and Tags are saved) */}
            {status !== "published" ? (
              <button
                type="button"
                onClick={handlePublish}
                disabled={!canPublish || publishing}
                title={
                  canPublish
                    ? "Publish this item to the live Marketplace"
                    : `Complete required sections first: ${missingSections.join(", ")}`
                }
                className="inline-flex items-center gap-1.5 rounded-[12px] bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-xs font-semibold text-white shadow-2xs transition-colors cursor-pointer"
              >
                {publishing ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Rocket className="size-3.5" />
                )}
                <span>{publishing ? "Publishing..." : "Publish"}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-3.5" />
                <span>Live in Marketplace</span>
              </span>
            )}
          </div>
        </div>

        {!canPublish && status !== "published" && (
          <p className="mt-2.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
            Save required sections before publishing: {missingSections.join(", ")}.
          </p>
        )}

        {feedback && (
          <div
            className={`mt-3 flex items-center gap-2 rounded-[12px] px-3.5 py-2 text-xs font-semibold ${
              feedback.type === "success"
                ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30"
                : "bg-rose-500/15 text-rose-800 dark:text-rose-200 border border-rose-500/30"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <AlertCircle className="size-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>

      {/* Storefront Marketplace Container (Mirrors /portal/marketplace/[idKey]) */}
      <div className="mx-auto max-w-6xl w-full min-w-0">
        {/* Marketplace Breadcrumb Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-200/80 dark:border-white/10 text-xs font-medium text-neutral-500 dark:text-neutral-400">
          <div className="flex flex-wrap items-center gap-2">
            <span>Home</span>
            <span>/</span>
            <span>Marketplace</span>
            {record.oem && (
              <>
                <span>/</span>
                <span className="text-neutral-900 dark:text-white font-semibold">
                  {record.oem}
                  {showHeadSubtitle ? ` - ${record.head}` : ""}
                </span>
              </>
            )}
          </div>

          <Link
            href="/portal/marketplace"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-300/80 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-800 hover:border-indigo-500 hover:text-indigo-700 dark:border-white/15 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700 transition-all shadow-2xs"
          >
            <ArrowLeft className="size-3.5" />
            <span>Open Live Marketplace</span>
          </Link>
        </div>

        {/* Hero Header Card (Exact Marketplace Storefront Layout) */}
        <section className="mt-7 rounded-2xl sm:rounded-3xl border border-neutral-200/90 bg-white/95 p-6 sm:p-8 md:p-10 shadow-lg backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/90">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6 md:gap-8">
            <div className="flex h-24 w-full sm:w-44 shrink-0 items-center justify-center rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-sm dark:border-white/15">
              <MarketplaceLogo logoUrl={record.oemLogoUrl} oem={record.oem} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
                  {record.oem || "OEM Partner"}
                </h1>
                {isLaunchingSoon && (
                  <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Coming Soon
                  </span>
                )}
              </div>

              {showHeadSubtitle && (
                <h2 className="mt-1 font-display text-base sm:text-lg font-bold text-indigo-700 dark:text-sky-400">
                  {record.head}
                </h2>
              )}

              {record.headDetails && (
                <p className="mt-3 font-sans text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed whitespace-pre-line">
                  {record.headDetails}
                </p>
              )}

              {record.tags?.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {record.tags.map((t) => (
                    <span
                      key={t.id}
                      className="inline-flex items-center gap-1 rounded-[12px] border border-neutral-200 dark:border-white/10 bg-neutral-100/80 dark:bg-neutral-800 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-200"
                    >
                      <Tag className="size-3 text-indigo-500 dark:text-sky-400" />
                      {t.category} • {t.subCategory}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-5">
                {isLaunchingSoon ? (
                  <div>
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="inline-flex items-center justify-center gap-2 rounded-[12px] border border-slate-300 bg-slate-200/90 px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-500 shadow-none cursor-not-allowed opacity-75 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-400"
                    >
                      <KeyRound className="size-4" />
                      <span>Request Access</span>
                    </button>
                    <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                      Product launching soon
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Simulated Marketplace CTA in Web View"
                    className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-brand-gradient px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 opacity-90 cursor-not-allowed"
                  >
                    <KeyRound className="size-4" />
                    <span>Request Access</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Marketplace Tabbed Content Card (Overview | Support | Videos) */}
        <section className="mt-7 rounded-2xl sm:rounded-3xl border border-neutral-200/90 bg-white/95 p-5 sm:p-8 shadow-md backdrop-blur-xl dark:border-white/10 dark:bg-neutral-900/90">
          <div
            role="tablist"
            aria-label="Marketplace solution sections"
            className="flex flex-wrap items-center gap-2 pb-5 border-b border-neutral-200/80 dark:border-white/10"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "overview"}
              onClick={() => setActiveTab("overview")}
              className={`inline-flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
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
              aria-selected={activeTab === "support"}
              onClick={() => setActiveTab("support")}
              className={`inline-flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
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
              aria-selected={activeTab === "videos"}
              onClick={() => setActiveTab("videos")}
              className={`inline-flex items-center gap-2 rounded-[12px] px-4 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === "videos"
                  ? "bg-brand-gradient text-white shadow-md shadow-indigo-600/20"
                  : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
              }`}
            >
              <PlayCircle className="size-4" />
              <span>Videos</span>
              {totalVideos > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${
                    activeTab === "videos"
                      ? "bg-white/20 text-white"
                      : "bg-neutral-200/80 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200"
                  }`}
                >
                  {totalVideos}
                </span>
              )}
            </button>
          </div>

          {/* Panel 1: Overview */}
          {activeTab === "overview" && (
            <div className="pt-6">
              <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-900 dark:text-white mb-5">
                Product Overview
              </h3>
              {record.overViewHtml ? (
                <div
                  className="oem-db-html overflow-x-auto text-sm leading-relaxed text-neutral-700 dark:text-neutral-200"
                  dangerouslySetInnerHTML={{ __html: record.overViewHtml }}
                />
              ) : (
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  No overview information available.
                </p>
              )}
            </div>
          )}

          {/* Panel 2: Support */}
          {activeTab === "support" && (
            <div className="pt-6">
              <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-900 dark:text-white mb-5">
                Support Information
              </h3>
              {record.supportHtml ? (
                <div
                  className="oem-db-html rounded-2xl border border-neutral-200/80 bg-neutral-50/70 dark:border-white/10 dark:bg-neutral-800/50 p-5 sm:p-6 overflow-x-auto text-sm leading-relaxed text-neutral-700 dark:text-neutral-200"
                  dangerouslySetInnerHTML={{ __html: record.supportHtml }}
                />
              ) : (
                <p className="text-sm text-neutral-500 dark:text-neutral-400">
                  No support information available.
                </p>
              )}
            </div>
          )}

          {/* Panel 3: Videos (YouTube + CDN) */}
          {activeTab === "videos" && (
            <div className="pt-6 space-y-6">
              <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-900 dark:text-white">
                Video Library
              </h3>

              {totalVideos > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {ytVideos.map((video, vIdx) => (
                    <div
                      key={`yt-${video.id}-${vIdx}`}
                      className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-neutral-950 shadow-sm dark:border-white/10"
                    >
                      <div className="relative aspect-video w-full">
                        <iframe
                          src={video.embedUrl}
                          title={`${record.oem} video ${vIdx + 1}`}
                          loading="lazy"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          className="absolute inset-0 h-full w-full border-0"
                        />
                      </div>
                    </div>
                  ))}

                  {cdnVideos.map((video) => (
                    <div
                      key={`cdn-${video.id}`}
                      className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-neutral-950 shadow-sm dark:border-white/10"
                    >
                      <div className="relative aspect-video w-full flex items-center justify-center bg-black">
                        {video.playableUrl ? (
                          <video
                            src={video.playableUrl}
                            controls
                            preload="metadata"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-xs text-neutral-400">Invalid CDN URL</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 px-4 py-2.5 bg-neutral-900 text-neutral-200 text-xs">
                        <Film className="size-3.5 text-sky-400 shrink-0" />
                        <span className="truncate font-semibold">{video.videoName}</span>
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
      </div>

      {/* Exact Marketplace Storefront Rich-HTML Normalization */}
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
        .oem-db-html p { margin-bottom: 0.75rem; }
        .oem-db-html ul,
        .oem-db-html ol {
          padding-left: 1.4rem;
          margin-bottom: 0.85rem;
          list-style-type: disc;
        }
        .oem-db-html ol { list-style-type: decimal; }
        .oem-db-html img {
          max-width: 100%;
          height: auto;
          border-radius: 0.75rem;
          margin: 1rem auto;
          border: 1px solid rgba(212, 212, 212, 0.7);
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
      `}</style>
    </div>
  );
}
