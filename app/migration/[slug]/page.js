"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { MigrationFlowDiagram } from "@/components/migration/flow-diagram";
import {
  EditorialMaskSection,
  SmokyMistSection
} from "@/components/ui/section-transitions";
import migrationsData from "@/data/migrations-data.json";
import {
  LuChevronLeft,
  LuArrowRight,
  LuShieldCheck,
  LuFileText,
  LuLayers,
  LuCalendar,
  LuCircleCheck,
  LuDownload,
  LuPrinter,
  LuWorkflow,
  LuDatabase,
  LuShare2,
  LuCopy,
  LuCheck,
  LuTerminal,
  LuTable,
  LuListChecks,
  LuBookmark,
  LuCode
} from "react-icons/lu";

const MIGRATION_GUIDES = [
  { slug: "CyberArkPAM", label: "Any PAM to CyberArk", short: "CyberArk PAM" },
  { slug: "GoogleChronicleSIEM", label: "Qradar to Google Chronicle", short: "Google Chronicle" },
  { slug: "SplunkSIEM", label: "Qradar to Splunk SIEM", short: "Splunk SIEM" }
];

function CodeBlockViewer({ codeObj, blockId, copiedId, onCopy }) {
  if (!codeObj || !codeObj.code) return null;
  const isCopied = copiedId === blockId;

  return (
    <div className="my-4 overflow-hidden rounded-2xl border border-neutral-200/90 dark:border-white/10 bg-neutral-900 text-neutral-100 shadow-md">
      <div className="flex items-center justify-between px-4 py-2.5 bg-neutral-950/80 border-b border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <span className="flex size-2 rounded-full bg-indigo-500" />
          <span className="font-mono text-xs font-semibold text-neutral-200">
            {codeObj.title || "Snippet"}
          </span>
          {codeObj.language && (
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-indigo-400">
              {codeObj.language}
            </span>
          )}
        </div>
        <button
          onClick={() => onCopy(codeObj.code, blockId)}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          title="Copy code"
        >
          {isCopied ? (
            <>
              <LuCheck className="size-3.5 text-emerald-400" />
              <span className="text-emerald-400 font-semibold">Copied!</span>
            </>
          ) : (
            <>
              <LuCopy className="size-3.5 text-neutral-400" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-4 custom-gold-scrollbar">
        <pre className="font-mono text-xs leading-relaxed whitespace-pre font-normal text-neutral-200 selection:bg-indigo-500/30">
          <code>{codeObj.code}</code>
        </pre>
      </div>
    </div>
  );
}

function StyledTable({ headers, rows }) {
  if (!rows || rows.length === 0) return null;
  return (
    <div className="overflow-x-auto rounded-xl border border-neutral-200/90 dark:border-white/10 custom-gold-scrollbar bg-white dark:bg-neutral-900/60 shadow-xs">
      <table className="w-full text-left text-xs border-collapse">
        {headers && headers.length > 0 && (
          <thead>
            <tr className="bg-indigo-50/80 dark:bg-indigo-500/10 font-bold text-neutral-900 dark:text-white border-b border-neutral-200/90 dark:border-white/10">
              {headers.map((h, i) => (
                <th key={i} className="p-3 sm:p-3.5 font-semibold text-neutral-900 dark:text-white">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, rIdx) => (
            <tr
              key={rIdx}
              className="border-b border-neutral-100 dark:border-white/5 last:border-b-0 hover:bg-neutral-50 dark:hover:bg-neutral-800/50 transition-colors"
            >
              {row.map((cell, cIdx) => (
                <td key={cIdx} className="p-3 sm:p-3.5 leading-snug text-neutral-700 dark:text-neutral-300">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ChecklistViewer({ groups }) {
  if (!groups || groups.length === 0) return null;
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 my-4">
      {groups.map((group, gIdx) => (
        <div
          key={gIdx}
          className="rounded-xl border border-neutral-200/80 dark:border-white/10 bg-white dark:bg-neutral-800/60 p-4 shadow-xs"
        >
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-neutral-100 dark:border-white/5">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 text-[10px] font-bold font-mono">
              {gIdx + 1}
            </span>
            <span className="text-xs font-bold font-display text-neutral-900 dark:text-white">
              {group.category}
            </span>
          </div>
          <ul className="space-y-2">
            {group.items.map((item, iIdx) => (
              <li key={iIdx} className="flex items-start gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                <LuCircleCheck className="size-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span className="leading-snug">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function MigrationGuidePage() {
  const params = useParams();
  const rawSlug = params?.slug || "CyberArkPAM";
  const [copiedCodeId, setCopiedCodeId] = useState(null);

  const handleCopyCode = (code, id) => {
    if (!navigator?.clipboard) return;
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => {
      setCopiedCodeId((curr) => (curr === id ? null : curr));
    }, 2000);
  };
  
  // Normalize slug matching
  const guideKey = useMemo(() => {
    const found = Object.keys(migrationsData).find(
      (k) => k.toLowerCase() === rawSlug.toLowerCase()
    );
    return found || "CyberArkPAM";
  }, [rawSlug]);

  const guide = migrationsData[guideKey] || migrationsData["CyberArkPAM"];

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
      <Navbar />

      <main className="flex-1 py-10 md:py-16">
        <div className="mx-auto max-w-6xl px-6 sm:px-10">

          {/* Breadcrumb Navigation */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <Link
                href="/"
                className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
              >
                <LuChevronLeft className="size-3.5" />
                <span>Home</span>
              </Link>
              <span>/</span>
              <span className="text-neutral-500 dark:text-neutral-400">Accelerators</span>
              <span>/</span>
              <span className="text-neutral-500 dark:text-neutral-400">Migration Services</span>
              <span>/</span>
              <span className="text-neutral-900 dark:text-white font-semibold truncate max-w-xs sm:max-w-md">
                {guide.title}
              </span>
            </div>

            {/* Quick Print Button */}
            <button
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:border-indigo-500 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors cursor-pointer"
            >
              <LuPrinter className="size-3.5" />
              <span>Print Guide</span>
            </button>
          </div>

          {/* Mini Guide Switcher Bar */}
          <div className="mb-8 flex items-center gap-2 overflow-x-auto pb-2 custom-gold-scrollbar">
            <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 shrink-0 mr-1">
              Active Guides:
            </span>
            {MIGRATION_GUIDES.map((item) => {
              const isActive = guideKey.toLowerCase() === item.slug.toLowerCase();
              return (
                <Link
                  key={item.slug}
                  href={`/migration/${item.slug}`}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-indigo-600 text-white shadow-md"
                      : "bg-white/80 dark:bg-neutral-800/80 border border-neutral-200/90 dark:border-white/10 text-neutral-700 dark:text-neutral-300 hover:border-indigo-500/50 hover:text-indigo-800 dark:hover:text-indigo-300"
                  }`}
                >
                  <LuFileText className="size-3" />
                  <span>{item.short}</span>
                </Link>
              );
            })}
          </div>

          {/* Guide Header Banner */}
          <div className="relative overflow-hidden rounded-3xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-neutral-900/95 p-6 sm:p-10 shadow-xl backdrop-blur-xl mb-10">
            <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-3xl pointer-events-none" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-50/80 dark:bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-800 dark:text-indigo-300 mb-4">
                <LuShieldCheck className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>{guide.badge || "Migration Accelerator"}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white font-display">
                {guide.title}
              </h1>

              <p className="mt-3 text-sm sm:text-base text-neutral-600 dark:text-neutral-300 leading-relaxed max-w-3xl">
                {guide.subtitle}
              </p>

              {/* Status Pills */}
              <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400">
                <span className="inline-flex items-center gap-1 rounded-md bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 font-mono">
                  Version {guide.version || "1.0.0"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-2.5 py-1 font-semibold">
                  <LuCircleCheck className="size-3" />
                  Status: Vetted & Approved
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/10 text-indigo-800 dark:text-indigo-300 px-2.5 py-1 font-semibold">
                  COE Reference Architecture
                </span>
              </div>
            </div>
          </div>

          {/* Transition: EditorialMaskSection (Sharp) — Left-to-Right Migration Flow Diagram */}
          {guide.flow && (
            <EditorialMaskSection className="mb-10">
            <div className="rounded-3xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-neutral-900/95 p-6 sm:p-8 shadow-xl backdrop-blur-xl">
              <MigrationFlowDiagram steps={guide.flow} />
            </div>
            </EditorialMaskSection>
          )}

          {/* Document Governance & Control Panel (for Google Chronicle & Structured Guides) */}
          {(guide.documentControl || guide.revisionHistory || guide.tableOfContents) && (
            <div className="mb-10 rounded-3xl border border-neutral-200/90 dark:border-white/10 bg-white/90 dark:bg-neutral-900/90 p-6 sm:p-8 shadow-md backdrop-blur-xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-200/80 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="flex size-8 rounded-xl bg-indigo-500/10 items-center justify-center text-indigo-700 dark:text-indigo-400">
                    <LuBookmark className="size-4" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white font-display">
                      Document Control & Architectural Specification
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Enterprise Technical Reference & Revision Audit Trail
                    </p>
                  </div>
                </div>
                {guide.documentStatus && (
                  <div className="flex flex-wrap items-center gap-2">
                    {guide.documentStatus.map((item, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-md bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-white/10 px-2.5 py-1 text-[11px] font-medium text-neutral-700 dark:text-neutral-300"
                      >
                        <strong className="font-semibold text-neutral-900 dark:text-white">{item.label}:</strong> {item.value}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Document Control & Revision History Tables Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {guide.documentControl && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                      <LuTable className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Document Control</span>
                    </span>
                    <StyledTable
                      headers={guide.documentControl.headers}
                      rows={guide.documentControl.rows}
                    />
                  </div>
                )}

                {guide.revisionHistory && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                      <LuTable className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Revision History</span>
                    </span>
                    <StyledTable
                      headers={guide.revisionHistory.headers}
                      rows={guide.revisionHistory.rows}
                    />
                  </div>
                )}
              </div>

              {/* Master Table of Contents Directory */}
              {guide.tableOfContents && (
                <div className="pt-4 border-t border-neutral-100 dark:border-white/5">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 mb-3">
                    <LuListChecks className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Master Blueprint Directory</span>
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {guide.tableOfContents.coreGuide && (
                      <div className="rounded-xl border border-neutral-100 dark:border-white/5 bg-neutral-50/60 dark:bg-neutral-800/30 p-4">
                        <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300 font-display block mb-2">
                          Core Implementation Guide
                        </span>
                        <ul className="space-y-1.5">
                          {guide.tableOfContents.coreGuide.map((item, i) => (
                            <li key={i} className="text-xs text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                              <span className="size-1 rounded-full bg-indigo-500 shrink-0" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {guide.tableOfContents.appendices && (
                      <div className="rounded-xl border border-neutral-100 dark:border-white/5 bg-neutral-50/60 dark:bg-neutral-800/30 p-4">
                        <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300 font-display block mb-2">
                          Appendices & Validation Checklists
                        </span>
                        <ul className="space-y-1.5">
                          {guide.tableOfContents.appendices.map((item, i) => (
                            <li key={i} className="text-xs text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                              <span className="size-1 rounded-full bg-indigo-500 shrink-0" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Content Renderers */}
          {guide.sections && guide.sections.length > 0 ? (
            /* Structured Sections */
            <div className="space-y-8">
              {guide.sections.map((sec, idx) => (
                <div
                  key={sec.id || idx}
                  id={sec.id}
                  className="rounded-3xl border border-neutral-200/90 dark:border-white/10 bg-white/90 dark:bg-neutral-900/90 p-6 sm:p-8 shadow-md backdrop-blur-xl"
                >
                  {/* Part Header Badge */}
                  {sec.part && (
                    <div className="mb-3">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-500/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300 border border-indigo-500/20">
                        {sec.part}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-3 mb-4 pb-3 border-b border-neutral-100 dark:border-white/10">
                    <span className="flex items-center justify-center size-7 rounded-lg bg-indigo-500/10 text-indigo-800 dark:text-indigo-300 font-bold text-xs font-mono">
                      {idx + 1}
                    </span>
                    <h2 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white font-display">
                      {sec.title}
                    </h2>
                  </div>

                  {sec.intro && (
                    <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed mb-6">
                      {sec.intro}
                    </p>
                  )}

                  {/* Subsections */}
                  {sec.subsections && sec.subsections.length > 0 && (
                    <div className="space-y-4">
                      {sec.subsections.map((sub, sIdx) => (
                        <div
                          key={sIdx}
                          className="rounded-2xl border border-neutral-100 dark:border-white/5 bg-neutral-50/50 dark:bg-neutral-800/40 p-4 sm:p-5"
                        >
                          <h3 className="text-sm font-bold text-neutral-900 dark:text-white font-display mb-3 flex items-center gap-2">
                            <span className="size-1.5 rounded-full bg-indigo-500" />
                            <span>{sub.title}</span>
                          </h3>

                          {/* Objective */}
                          {sub.objective && (
                            <p className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed font-sans mb-3">
                              <strong className="font-semibold text-neutral-900 dark:text-white">Objective: </strong>
                              {sub.objective}
                            </p>
                          )}

                          {/* Intro / Content */}
                          {(sub.intro || sub.content) && !sub.stakeholderNodes && (
                            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed mb-3">
                              {sub.intro || sub.content}
                            </p>
                          )}

                          {/* Bullet Points */}
                          {sub.bullets && sub.bullets.length > 0 && (
                            <ul className="space-y-2 my-3 pl-1">
                              {sub.bullets.map((b, bIdx) => (
                                <li key={bIdx} className="flex items-start gap-2 text-xs sm:text-sm text-neutral-700 dark:text-neutral-300">
                                  <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 mt-0.5">
                                    <LuCircleCheck className="size-3" />
                                  </span>
                                  <span className="leading-snug">{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {/* Visual Stakeholder Nodes (CyberArk PAM) */}
                          {sub.stakeholderNodes && sub.stakeholderNodes.length > 0 && (
                            <div className="space-y-4 pt-1">
                              <div className="my-5 rounded-2xl border border-neutral-200/90 dark:border-white/10 bg-white/80 dark:bg-neutral-900/80 p-5 sm:p-7 shadow-xs">
                                <div className="text-center mb-5">
                                  <span className="font-display text-[11px] font-bold uppercase tracking-widest text-indigo-700 dark:text-sky-400">
                                    Stakeholder Hierarchy Diagram
                                  </span>
                                </div>

                                <div className="flex flex-col items-center max-w-sm sm:max-w-md mx-auto">
                                  {sub.stakeholderNodes.map((node, nIdx) => (
                                    <React.Fragment key={node.step || nIdx}>
                                      <div className="w-full flex items-center gap-3.5 rounded-xl border border-neutral-200/90 dark:border-white/10 bg-white dark:bg-neutral-800/90 px-4 py-3 shadow-2xs hover:border-indigo-500/50 dark:hover:border-sky-500/50 transition-all duration-200">
                                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 dark:bg-sky-500/15 text-indigo-800 dark:text-sky-300 font-mono text-xs font-bold border border-indigo-500/20 dark:border-sky-500/30">
                                          {node.step}
                                        </span>
                                        <div className="flex-1 min-w-0">
                                          <div className="flex flex-wrap items-baseline gap-1.5">
                                            <span className="font-display text-xs sm:text-sm font-bold text-neutral-900 dark:text-white">
                                              {node.title}
                                            </span>
                                            {node.subtitle && (
                                              <span className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 font-mono font-medium">
                                                {node.subtitle}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      {nIdx < sub.stakeholderNodes.length - 1 && (
                                        <div className="flex flex-col items-center my-1 select-none">
                                          <div className="w-0.5 h-3 bg-neutral-300 dark:bg-neutral-700" />
                                          <svg
                                            className="size-3.5 text-indigo-600 dark:text-sky-400 -mt-0.5"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          >
                                            <path d="M12 5v14M19 12l-7 7-7-7" />
                                          </svg>
                                        </div>
                                      )}
                                    </React.Fragment>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Checklist Groups (Chronicle Final Implementation Checklist) */}
                          {sub.checklistGroups && sub.checklistGroups.length > 0 && (
                            <ChecklistViewer groups={sub.checklistGroups} />
                          )}

                          {/* Code Block Viewer */}
                          {sub.code && (
                            <CodeBlockViewer
                              codeObj={sub.code}
                              blockId={`code-${idx}-${sIdx}`}
                              copiedId={copiedCodeId}
                              onCopy={handleCopyCode}
                            />
                          )}

                          {/* Subsection Table if any */}
                          {sub.table && (
                            <div className="my-4">
                              <StyledTable headers={sub.table.headers} rows={sub.table.rows} />
                            </div>
                          )}

                          {/* Action Items */}
                          {sub.actionItems && (
                            <p className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed font-sans mt-3">
                              <strong className="font-semibold text-neutral-900 dark:text-white">Action Items: </strong>
                              {sub.actionItems}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Section Tables */}
                  {sec.tables && sec.tables.length > 0 && (
                    <div className="mt-6 space-y-4">
                      {sec.tables.map((tdata, tIdx) => (
                        <StyledTable
                          key={tIdx}
                          headers={tdata[0]}
                          rows={tdata.slice(1)}
                        />
                      ))}
                    </div>
                  )}

                  {/* Footer Note */}
                  {sec.footerNote && (
                    <div className="mt-4 rounded-xl border border-indigo-500/20 bg-indigo-50/50 dark:bg-indigo-500/5 px-4 py-3 text-xs text-indigo-800 dark:text-indigo-300 font-mono">
                      {sec.footerNote}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : guide.blocks && guide.blocks.length > 0 ? (
            /* Fallback Blocks */
            <div className="rounded-3xl border border-neutral-200/90 dark:border-white/10 bg-white/90 dark:bg-neutral-900/90 p-6 sm:p-10 shadow-md backdrop-blur-xl space-y-4">
              {guide.blocks.map((block, bIdx) => {
                if (block.type === "heading") {
                  return (
                    <div key={bIdx} className="pt-4 first:pt-0">
                      <h3 className="text-base sm:text-lg font-bold text-neutral-900 dark:text-white font-display border-l-2 border-indigo-500 pl-3">
                        {block.text}
                      </h3>
                    </div>
                  );
                }

                if (block.type === "table") {
                  return (
                    <StyledTable
                      key={bIdx}
                      headers={block.data?.[0]}
                      rows={block.data?.slice(1)}
                    />
                  );
                }

                return (
                  <p key={bIdx} className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {block.text}
                  </p>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-neutral-200 dark:border-white/10 p-8 text-center">
              <p className="text-sm text-neutral-500">Guide content loading...</p>
            </div>
          )}

          {/* Transition: SmokyMistSection (Soft) — Migration lab request-access & ROI calculator CTA */}
          <SmokyMistSection className="mt-12">
          {/* Action Footer */}
          <div className="rounded-3xl border border-indigo-500/20 bg-gradient-to-r from-indigo-50/80 via-white to-indigo-50/80 dark:from-neutral-900 dark:via-neutral-800 dark:to-neutral-900 p-8 text-center shadow-lg">
            <h3 className="text-lg sm:text-xl font-bold text-neutral-900 dark:text-white font-display">
              Ready to execute this migration blueprint?
            </h3>
            <p className="mt-2 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 max-w-xl mx-auto">
              Our certified Center of Excellence engineers can stage, benchmark, and validate this exact migration in a zero-risk lab environment before production rollout.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/request-access"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow hover:bg-indigo-700 transition-all"
              >
                <span>Request Access — Migration Lab</span>
                <LuArrowRight className="size-4" />
              </Link>
              <Link
                href="/calculator/pam"
                className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 dark:border-white/10 px-5 py-2.5 text-xs sm:text-sm font-semibold text-neutral-700 dark:text-neutral-300 hover:border-indigo-500 transition-all"
              >
                <span>Calculate PAM ROI</span>
              </Link>
            </div>
          </div>
          </SmokyMistSection>

        </div>
      </main>

      <Footer />
    </div>
  );
}
