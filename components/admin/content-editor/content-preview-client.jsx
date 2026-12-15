"use client";

/**
 * ============================================================================
 * Content Editor Admin Preview UI (Dashboard User Portal View)
 * ============================================================================
 * Rendered by:
 *   - `app/dashboard/admin/content-editor/[id]/preview/page.jsx`
 *     (data loaded & RBAC-verified in `lib/content-editor-server.js`)
 * What this file owns:
 *   - Top Admin Preview header + `Edit` | `Preview` | `Web View` mode switcher
 *   - Authenticated User Portal view of `content` (`Overview`, `How to Access`,
 *     `Resources & Playbooks`, `YouTube & CDN Videos`, `Support Details`, `Tags`)
 * ============================================================================
 */

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Globe,
  Headphones,
  KeyRound,
  Layers,
  Pencil,
  ShieldCheck,
  Tag,
  Video,
} from "lucide-react";

function StatusBadge({ status }) {
  const s = String(status || "draft").toLowerCase();
  if (s === "published") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
        <span className="size-1.5 rounded-full bg-emerald-500" />
        Published
      </span>
    );
  }
  if (s === "private") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
        <span className="size-1.5 rounded-full bg-sky-500" />
        Private
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
      <span className="size-1.5 rounded-full bg-amber-500" />
      Draft
    </span>
  );
}

function OemLogoFrame({ logoUrl, oem }) {
  const [failed, setFailed] = useState(false);
  if (!logoUrl || failed) {
    return (
      <div className="flex flex-col items-center justify-center text-neutral-500 dark:text-neutral-400">
        <Building2 className="size-6 mb-1" />
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
          {(oem || "OEM").slice(0, 6)}
        </span>
      </div>
    );
  }
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={logoUrl}
      alt={oem || "OEM Logo"}
      className="max-h-12 max-w-full object-contain"
      onError={() => setFailed(true)}
    />
  );
}

export default function ContentPreviewClient({ record }) {
  const [activeTab, setActiveTab] = useState("overview");
  const [copiedKey, setCopiedKey] = useState(null);

  const totalVideos = (record.ytVideos?.length || 0) + (record.cdnVideos?.length || 0);
  const totalDocs = (record.resources?.length || 0) + (record.playbooks?.length || 0);

  const handleCopy = (key, value) => {
    if (!value || typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(String(value)).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 2000);
    });
  };

  return (
    <div className="w-full min-w-0 space-y-6 pb-16">
      {/* Top Admin Preview Banner + Mode Switcher */}
      <div className="rounded-2xl border border-neutral-200 bg-white/80 dark:border-white/10 dark:bg-black/40 px-5 py-4 backdrop-blur-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <Link
              href="/dashboard/admin/content-editor"
              className="inline-flex items-center gap-1.5 rounded-[12px] border border-neutral-300 dark:border-white/15 bg-white dark:bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>Catalog</span>
            </Link>
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-[12px] bg-indigo-600 text-white px-2.5 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider">
                <Eye className="size-3.5" />
                Admin Preview
              </span>
              <span className="text-xs sm:text-sm font-semibold text-neutral-900 dark:text-white truncate">
                Dashboard User View
              </span>
              <StatusBadge status={record.contentStatus} />
            </div>
          </div>

          {/* Mode Switcher Tabs: Edit | Preview | Web View */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-[12px] border border-neutral-200 bg-neutral-100/80 dark:border-white/15 dark:bg-[#161616] p-1">
              <Link
                href={`/dashboard/admin/content-editor/editor?id=${record.id}`}
                className="inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-white/80 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
              >
                <Pencil className="size-3.5" />
                <span>Edit</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-[9px] bg-neutral-900 dark:bg-white px-3 py-1.5 text-xs font-semibold text-white dark:text-neutral-900 shadow-2xs">
                <Eye className="size-3.5" />
                <span>Preview</span>
              </span>
              <Link
                href={`/dashboard/admin/content-editor/${record.id}/web-view`}
                className="inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-white/80 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors"
              >
                <Globe className="size-3.5" />
                <span>Web View</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* User Dashboard Hero Surface */}
      <section className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/80 dark:bg-black/30 p-6 sm:p-8 backdrop-blur-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5 min-w-0">
            <div className="h-16 w-32 rounded-[12px] bg-white border border-neutral-200/90 dark:border-white/15 p-2.5 flex items-center justify-center shrink-0 shadow-2xs">
              <OemLogoFrame logoUrl={record.oemLogoUrl} oem={record.oem} />
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-[12px] text-[10px] font-mono uppercase tracking-wider bg-indigo-500/10 text-indigo-700 dark:text-sky-200 border border-indigo-500/20">
                  {record.oem || "OEM"}
                </span>

                {record.comingSoon === "Yes" ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[12px] text-[10px] font-mono bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                    <span className="size-1.5 rounded-full bg-amber-500" />
                    Coming Soon
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[12px] text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Available
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-white font-sans break-words">
                {record.head || "Untitled Solution"}
              </h1>

              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
                Content #{record.id}
                {record.idKey ? ` • Key: ${record.idKey.slice(0, 18)}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-neutral-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-neutral-900 opacity-85 cursor-not-allowed"
              title="Simulated user CTA inside Admin Preview"
            >
              <KeyRound className="size-3.5" />
              <span>{record.comingSoon === "Yes" ? "Launching Soon" : "Request Lab Access"}</span>
            </button>
          </div>
        </div>

        {/* Executive Briefing (`headDetails`) */}
        {record.headDetails && (
          <div className="mt-5 p-4 rounded-[12px] bg-neutral-50/80 dark:bg-white/[0.03] border border-neutral-200/80 dark:border-white/10">
            <h2 className="text-[10px] font-mono text-indigo-600 dark:text-sky-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" />
              <span>Executive Briefing</span>
            </h2>
            <p className="text-xs sm:text-sm leading-relaxed text-neutral-700 dark:text-neutral-300 whitespace-pre-line">
              {record.headDetails}
            </p>
          </div>
        )}

        {/* Tags (`contentcategory`) */}
        {record.tags?.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mr-1">
              <Tag className="size-3" />
              Tags:
            </span>
            {record.tags.map((t) => (
              <span
                key={t.id}
                className="inline-flex items-center rounded-[12px] border border-neutral-200 dark:border-white/10 bg-neutral-100/80 dark:bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-200"
              >
                {t.category} • {t.subCategory}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Tabbed User Portal Content */}
      <section className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/80 dark:bg-black/30 backdrop-blur-sm overflow-hidden">
        <div
          role="tablist"
          aria-label="Dashboard user view sections"
          className="flex items-center gap-2 px-5 border-b border-neutral-200/80 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.02] text-xs font-medium overflow-x-auto"
        >
          {[
            { id: "overview", label: "Overview", icon: Layers },
            {
              id: "access",
              label: "How to Access",
              icon: KeyRound,
              count: (record.accessSteps?.length || 0) + (record.accessCredentials?.length || 0),
            },
            { id: "docs", label: "Resources & Playbooks", icon: FileText, count: totalDocs },
            { id: "videos", label: "Videos", icon: Video, count: totalVideos },
            { id: "support", label: "Support Details", icon: Headphones },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`py-3.5 px-3 border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? "border-indigo-600 dark:border-sky-300 text-neutral-900 dark:text-white font-semibold"
                    : "border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{tab.label}</span>
                {typeof tab.count === "number" && (
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-mono bg-neutral-200/80 dark:bg-white/10 text-neutral-700 dark:text-neutral-200">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Panel: Overview */}
        {activeTab === "overview" && (
          <div className="p-6 sm:p-8">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-4">
              Technical Overview &amp; Architecture
            </h2>
            {record.overViewHtml ? (
              <div
                className="coe-preview-html overflow-x-auto text-sm leading-relaxed text-neutral-700 dark:text-neutral-200"
                dangerouslySetInnerHTML={{ __html: record.overViewHtml }}
              />
            ) : (
              <div className="rounded-[12px] border border-dashed border-neutral-300 dark:border-white/15 p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                No overview content saved yet.
              </div>
            )}
          </div>
        )}

        {/* Panel: How to Access */}
        {activeTab === "access" && (
          <div className="p-6 sm:p-8 space-y-6">
            {record.howToAccess && (
              <div className="rounded-[12px] border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.03] p-5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                  Access Instructions
                </h3>
                <p className="text-sm leading-relaxed text-neutral-700 dark:text-neutral-200 whitespace-pre-line">
                  {record.howToAccess}
                </p>
              </div>
            )}

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3">
                Access Steps ({record.accessSteps?.length || 0})
              </h3>
              {record.accessSteps?.length > 0 ? (
                <ol className="space-y-3">
                  {record.accessSteps.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 rounded-[12px] border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/[0.03] p-4"
                    >
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white font-mono text-xs font-bold">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-neutral-900 dark:text-white">
                          {step.title}
                        </p>
                        {step.description && (
                          <p className="mt-1 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 whitespace-pre-line">
                            {step.description}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  No structured access steps saved.
                </p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3">
                Lab Credentials ({record.accessCredentials?.length || 0})
              </h3>
              {record.accessCredentials?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {record.accessCredentials.map((cred, idx) => {
                    const copyId = `cred-${idx}`;
                    return (
                      <div
                        key={idx}
                        className="rounded-[12px] border border-neutral-200 dark:border-white/10 bg-neutral-50/80 dark:bg-white/[0.03] p-4 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                            {cred.label}
                          </p>
                          <p className="mt-1 text-sm font-mono font-semibold text-neutral-900 dark:text-white break-all">
                            {cred.value || "—"}
                          </p>
                          {cred.notes && (
                            <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-300">
                              {cred.notes}
                            </p>
                          )}
                        </div>
                        {cred.value && (
                          <button
                            type="button"
                            onClick={() => handleCopy(copyId, cred.value)}
                            className="inline-flex items-center gap-1 rounded-[10px] border border-neutral-200 dark:border-white/15 bg-white dark:bg-black/40 px-2.5 py-1.5 text-[11px] font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-white/10 shrink-0 cursor-pointer"
                          >
                            {copiedKey === copyId ? (
                              <>
                                <Check className="size-3 text-emerald-500" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="size-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  No access credentials saved.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Panel: Resources & Playbooks */}
        {activeTab === "docs" && (
          <div className="p-6 sm:p-8 space-y-8">
            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3 flex items-center gap-1.5">
                <FileText className="size-3.5" />
                <span>Resources ({record.resources?.length || 0})</span>
              </h3>
              {record.resources?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {record.resources.map((res) => (
                    <div
                      key={res.id}
                      className="flex items-center justify-between gap-3 rounded-[12px] border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.03] px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="size-4 text-indigo-600 dark:text-sky-300 shrink-0" />
                        <span className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white truncate">
                          {res.fileName}
                        </span>
                      </div>
                      {res.url && (
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-[10px] border border-neutral-300 dark:border-white/15 bg-white dark:bg-black/40 px-2.5 py-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-white/10 shrink-0"
                        >
                          <Download className="size-3.5" />
                          <span>Open</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  No downloadable resources attached.
                </p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3 flex items-center gap-1.5">
                <BookOpen className="size-3.5" />
                <span>Demo / PoC Playbooks ({record.playbooks?.length || 0})</span>
              </h3>
              {record.playbooks?.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {record.playbooks.map((pb) => (
                    <div
                      key={pb.id}
                      className="flex items-center justify-between gap-3 rounded-[12px] border border-neutral-200 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.03] px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <BookOpen className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="text-xs sm:text-sm font-medium text-neutral-900 dark:text-white truncate">
                          {pb.fileName}
                        </span>
                      </div>
                      {pb.url && (
                        <a
                          href={pb.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-[10px] border border-neutral-300 dark:border-white/15 bg-white dark:bg-black/40 px-2.5 py-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-white/10 shrink-0"
                        >
                          <Download className="size-3.5" />
                          <span>Open</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  No playbooks attached.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Panel: Videos (YouTube + CDN) */}
        {activeTab === "videos" && (
          <div className="p-6 sm:p-8 space-y-8">
            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3 flex items-center gap-1.5">
                <Video className="size-3.5" />
                <span>YouTube Videos ({record.ytVideos?.length || 0})</span>
              </h3>
              {record.ytVideos?.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {record.ytVideos.map((yt, idx) => (
                    <div
                      key={yt.id}
                      className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-white/10 bg-black"
                    >
                      <div className="aspect-video w-full">
                        <iframe
                          src={yt.embedUrl}
                          title={`${record.head} YouTube video ${idx + 1}`}
                          loading="lazy"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="h-full w-full border-0"
                        />
                      </div>
                      <div className="flex items-center justify-between px-4 py-2.5 bg-neutral-900 text-neutral-200 text-xs">
                        <span className="font-mono truncate">{yt.ytCode}</span>
                        <a
                          href={yt.watchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sky-400 hover:underline shrink-0"
                        >
                          <span>YouTube</span>
                          <ExternalLink className="size-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  No YouTube videos linked.
                </p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3 flex items-center gap-1.5">
                <Film className="size-3.5" />
                <span>CDN Hosted Videos ({record.cdnVideos?.length || 0})</span>
              </h3>
              {record.cdnVideos?.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {record.cdnVideos.map((vid) => (
                    <div
                      key={vid.id}
                      className="rounded-2xl overflow-hidden border border-neutral-200 dark:border-white/10 bg-black"
                    >
                      <div className="aspect-video w-full bg-black flex items-center justify-center">
                        {vid.playableUrl ? (
                          <video
                            src={vid.playableUrl}
                            controls
                            preload="metadata"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-xs text-neutral-400">Invalid video URL</span>
                        )}
                      </div>
                      <div className="px-4 py-3 bg-neutral-900 text-neutral-100">
                        <p className="text-xs font-semibold truncate">{vid.videoName}</p>
                        {vid.videoDescription && (
                          <p className="mt-0.5 text-[11px] text-neutral-400 line-clamp-2">
                            {vid.videoDescription}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  No CDN videos uploaded.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Panel: Support Details */}
        {activeTab === "support" && (
          <div className="p-6 sm:p-8">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-4">
              Support Information
            </h2>
            {record.supportHtml ? (
              <div
                className="coe-preview-html rounded-[12px] border border-neutral-200/80 dark:border-white/10 bg-neutral-50/70 dark:bg-white/[0.03] p-5 overflow-x-auto text-sm leading-relaxed text-neutral-700 dark:text-neutral-200"
                dangerouslySetInnerHTML={{ __html: record.supportHtml }}
              />
            ) : (
              <div className="rounded-[12px] border border-dashed border-neutral-300 dark:border-white/15 p-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                No support details saved yet.
              </div>
            )}
          </div>
        )}
      </section>

      <style jsx global>{`
        .coe-preview-html h1,
        .coe-preview-html h2,
        .coe-preview-html h3,
        .coe-preview-html h4 {
          font-weight: 700;
          margin-top: 1.25rem;
          margin-bottom: 0.6rem;
          line-height: 1.35;
          color: #171717;
        }
        .coe-preview-html h1 { font-size: 1.35rem; }
        .coe-preview-html h2 { font-size: 1.15rem; }
        .coe-preview-html h3 { font-size: 1.02rem; }
        .coe-preview-html p { margin-bottom: 0.75rem; }
        .coe-preview-html ul,
        .coe-preview-html ol {
          padding-left: 1.4rem;
          margin-bottom: 0.85rem;
          list-style-type: disc;
        }
        .coe-preview-html ol { list-style-type: decimal; }
        .coe-preview-html img {
          max-width: 100%;
          height: auto;
          border-radius: 0.75rem;
          margin: 1rem 0;
          border: 1px solid rgba(212, 212, 212, 0.7);
        }
        .coe-preview-html a {
          color: #0b63d6;
          text-decoration: underline;
        }
        .dark .coe-preview-html h1,
        .dark .coe-preview-html h2,
        .dark .coe-preview-html h3,
        .dark .coe-preview-html h4,
        .dark .coe-preview-html strong,
        .dark .coe-preview-html b {
          color: #ffffff;
        }
        .dark .coe-preview-html p,
        .dark .coe-preview-html li,
        .dark .coe-preview-html td,
        .dark .coe-preview-html th {
          color: #d4d4d4;
        }
        .dark .coe-preview-html a {
          color: #38bdf8;
        }
        .dark .coe-preview-html img {
          border-color: rgba(255, 255, 255, 0.14);
        }
      `}</style>
    </div>
  );
}
