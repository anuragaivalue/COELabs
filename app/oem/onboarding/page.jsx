"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  Rocket,
  RotateCcw,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { IValueEmblem } from "@/components/ui/ivalue-logo";
import {
  OEM_DEMO_LINK_TYPES,
  formatZodErrors,
  oemOnboardingSubmitSchema,
} from "@/lib/validations/oem-onboarding";
import { cn } from "@/lib/utils";

const LOGO_ACCEPT = "image/png,image/jpeg,image/webp,image/gif,.png,.jpg,.jpeg,.webp,.gif";
const DOC_ACCEPT =
  "application/pdf,video/mp4,video/webm,image/png,image/jpeg,image/webp,image/gif,.pdf,.mp4,.webm,.png,.jpg,.jpeg,.webp,.gif";

function formatBytes(bytes) {
  const n = Number(bytes || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * XHR multipart uploader with live upload progress for `/api/oem-onboarding/upload`.
 */
function uploadOemAssetWithProgress({ file, uploadRole, onProgress }) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("uploadRole", uploadRole);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/oem-onboarding/upload");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof onProgress === "function") {
        onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      let json = {};
      try {
        json = JSON.parse(xhr.responseText || "{}");
      } catch {
        json = {};
      }
      if (xhr.status >= 200 && xhr.status < 300 && json?.success) {
        if (typeof onProgress === "function") onProgress(100);
        resolve(json);
      } else {
        reject(new Error(json?.message || `Upload failed (HTTP ${xhr.status}).`));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during file upload."));
    xhr.send(formData);
  });
}

/**
 * Public OEM Onboarding Intake Page (`/oem/onboarding`)
 * --------------------------------------------------------------------------
 * Accessible without sign-in; linked from "Start OEM Onboarding" on `/oem`.
 * Validates all inputs strictly via shared Zod schema (`oemOnboardingSubmitSchema`)
 * on both client and server, uploads Logo + PDF/Video/Media files to GCP Cloud
 * Storage, and saves records into MySQL `oem_onboardings`.
 */
export default function OemOnboardingPage() {
  const logoInputRef = useRef(null);
  const docInputRef = useRef(null);

  const [oemName, setOemName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [details, setDetails] = useState("");
  const [comments, setComments] = useState("");
  const [requests, setRequests] = useState("");
  const [privacyPolicyAccepted, setPrivacyPolicyAccepted] = useState(false);

  // Logo upload state
  const [logoAsset, setLogoAsset] = useState(null); // { url, proxyUrl, gcsPath, filename, originalName, sizeBytes }
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [logoProgress, setLogoProgress] = useState(0);
  const [logoError, setLogoError] = useState("");

  // PDF / Video / Media documentation upload state
  const [documentation, setDocumentation] = useState([]);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [docProgress, setDocProgress] = useState(0);
  const [docError, setDocError] = useState("");

  // Dynamic Demo Video Flow / Media Links rows
  const [demoLinks, setDemoLinks] = useState([]);

  // Validation & Submission state
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);

  const clearFieldError = (key) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleLogoFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setLogoError("");
    if (file.size > 5 * 1024 * 1024) {
      setLogoError("Logo image must be 5MB or smaller.");
      return;
    }

    setUploadingLogo(true);
    setLogoProgress(5);
    try {
      const res = await uploadOemAssetWithProgress({
        file,
        uploadRole: "logo",
        onProgress: setLogoProgress,
      });
      setLogoAsset({
        url: res.url,
        proxyUrl: res.proxyUrl || res.url,
        gcsPath: res.gcsPath,
        filename: res.filename,
        originalName: res.originalName || file.name,
        sizeBytes: res.sizeBytes || file.size,
      });
      clearFieldError("logoUrl");
    } catch (err) {
      setLogoError(err?.message || "Failed to upload OEM logo.");
    } finally {
      setUploadingLogo(false);
      setLogoProgress(0);
    }
  };

  const handleDocFilesChange = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;

    setDocError("");
    const remainingSlots = Math.max(0, 10 - documentation.length);
    if (remainingSlots <= 0) {
      setDocError("You can attach a maximum of 10 documentation/media files.");
      return;
    }

    const batch = files.slice(0, remainingSlots);
    setUploadingDoc(true);
    try {
      for (const file of batch) {
        setDocProgress(5);
        const res = await uploadOemAssetWithProgress({
          file,
          uploadRole: "documentation",
          onProgress: setDocProgress,
        });
        setDocumentation((prev) => [
          ...prev,
          {
            name: res.originalName || file.name,
            url: res.url,
            proxyUrl: res.proxyUrl || res.url,
            gcsPath: res.gcsPath,
            mimeType: res.mimeType,
            sizeBytes: res.sizeBytes || file.size,
            kind: res.kind || "PDF",
          },
        ]);
      }
      clearFieldError("documentation");
    } catch (err) {
      setDocError(err?.message || "Failed to upload documentation file.");
    } finally {
      setUploadingDoc(false);
      setDocProgress(0);
    }
  };

  const addDemoLinkRow = () => {
    if (demoLinks.length >= 10) return;
    setDemoLinks((prev) => [
      ...prev,
      { title: "", url: "", type: OEM_DEMO_LINK_TYPES[0] },
    ]);
  };

  const updateDemoLinkRow = (idx, key, val) => {
    setDemoLinks((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [key]: val } : item))
    );
    clearFieldError(`demoLinks.${idx}.${key}`);
  };

  const removeDemoLinkRow = (idx) => {
    setDemoLinks((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleReset = () => {
    setOemName("");
    setContactEmail("");
    setDetails("");
    setComments("");
    setRequests("");
    setPrivacyPolicyAccepted(false);
    setLogoAsset(null);
    setDocumentation([]);
    setDemoLinks([]);
    setFieldErrors({});
    setSubmitError("");
    setLogoError("");
    setDocError("");
    setSubmittedRecord(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || uploadingLogo || uploadingDoc) return;

    setSubmitError("");
    setFieldErrors({});

    // Strip completely blank demo link rows before validation, while validating partially filled ones
    const activeDemoLinks = demoLinks.filter(
      (link) => link.title.trim() || link.url.trim()
    );

    const payload = {
      oemName,
      contactEmail,
      logoUrl: logoAsset?.url || "",
      logoFilename: logoAsset?.filename || "",
      logoGcsPath: logoAsset?.gcsPath || "",
      details,
      documentation: documentation.map((d) => ({
        name: d.name,
        url: d.url,
        gcsPath: d.gcsPath,
        mimeType: d.mimeType,
        sizeBytes: d.sizeBytes,
        kind: d.kind,
      })),
      demoLinks: activeDemoLinks,
      comments,
      requests,
      privacyPolicyAccepted,
    };

    // 1. Strict client-side Zod validation before touching the server
    const clientCheck = oemOnboardingSubmitSchema.safeParse(payload);
    if (!clientCheck.success) {
      const { fieldErrors: errs, message } = formatZodErrors(clientCheck.error);
      setFieldErrors(errs);
      setSubmitError(message);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/oem-onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clientCheck.data),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.success) {
        if (json?.errors && typeof json.errors === "object") {
          setFieldErrors(json.errors);
        }
        setSubmitError(
          json?.message || "Please review the highlighted fields and try again."
        );
        return;
      }

      setSubmittedRecord(json.submission || { id: json.id, oemName: clientCheck.data.oemName });
    } catch {
      setSubmitError("Network error while submitting OEM onboarding. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputBaseClass =
    "w-full rounded-xl border bg-white px-3.5 py-2.5 font-sans text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-black/40 dark:text-white dark:placeholder:text-slate-500 transition-colors";
  const inputNormalBorder =
    "border-slate-200 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-white/15 dark:focus:border-sky-400 dark:focus:ring-sky-400/20";
  const inputErrorBorder =
    "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-500/70";

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-foreground transition-colors duration-900">
      <Navbar />

      <main className="flex-1 py-10 sm:py-16">
        <div className="mx-auto max-w-4xl px-5 sm:px-8">
          {/* Top Breadcrumb / Back Link */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <Link
              href="/oem"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-3.5 py-2 font-sans text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-white/15 dark:bg-[#0b1430]/85 dark:text-slate-200 dark:hover:border-sky-400/50 dark:hover:text-sky-300 transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>Back to OEM Program</span>
            </Link>

            <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3.5 py-1 font-mono text-[11px] font-medium text-indigo-700 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300">
              <IValueEmblem className="size-3.5" />
              <span>OEM CoE Onboarding Intake</span>
            </span>
          </div>

          {/* Hero Card (16px radius) */}
          <div className="rounded-2xl border border-slate-200/90 bg-white/90 p-6 sm:p-8 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#0b1430]/90 mb-6">
            <div className="flex items-start gap-4">
              <div className="hidden sm:flex size-12 shrink-0 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-sky-400/25 dark:bg-sky-500/15 dark:text-sky-300">
                <Rocket className="size-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[11px] uppercase tracking-wider text-indigo-600 dark:text-sky-300">
                  iValue Center of Excellence
                </p>
                <h1 className="mt-1 font-sans text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  Start OEM Onboarding
                </h1>
                <p className="mt-2 font-sans text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Share your brand logo, solution summary, PDF/video documentation, demo walkthrough flows, and lab integration requests. Our Solutions Architecture team will review your submission directly in the CoE console.
                </p>
              </div>
            </div>
          </div>

          {/* Confirmation Card OR Form */}
          {submittedRecord ? (
            <div className="rounded-[16px] border border-slate-200 bg-white p-8 sm:p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-5">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-50 text-emerald-600 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                <CheckCircle2 className="size-8" />
              </div>

              <div>
                <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-50 px-3 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                  Submission #{submittedRecord.id} • Status: Pending Review
                </span>
                <h2 className="mt-3 font-sans text-2xl font-bold text-slate-900 dark:text-white">
                  OEM Onboarding Submitted
                </h2>
                <p className="mx-auto mt-2 max-w-lg font-sans text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Thank you! Onboarding materials for{" "}
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    {submittedRecord.oemName || oemName}
                  </strong>{" "}
                  have been securely stored and queued for iValue CoE review.
                </p>
              </div>

              <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-slate-50 p-4 text-left font-mono text-xs dark:border-slate-700 dark:bg-slate-800/80 space-y-2.5">
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Brand Logo:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {logoAsset ? "Uploaded to GCP" : "Not provided"}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Documentation Files:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {documentation.length} attached
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500 dark:text-slate-400">Demo / Media Links:</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {demoLinks.filter((l) => l.title.trim() || l.url.trim()).length} linked
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-5 py-2.5 font-sans text-xs font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  <span>Submit Another OEM</span>
                </button>
                <Link
                  href="/oem"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-5 py-2.5 font-sans text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  Return to OEM Program
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-50/90 p-4 font-sans text-xs sm:text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Section 1: OEM Identity, Logo & Details */}
              <div className="rounded-2xl border border-slate-200/90 bg-white/92 p-6 sm:p-8 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#0b1430]/90 space-y-5">
                <div className="border-b border-slate-200/80 pb-3 dark:border-white/10">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-indigo-600 dark:text-sky-300">
                    Step 01 • Brand Profile
                  </p>
                  <h2 className="mt-0.5 font-sans text-base font-bold text-slate-900 dark:text-white">
                    OEM Identity, Brand Logo &amp; Summary
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <label
                      htmlFor="oem-name"
                      className="mb-1.5 block font-sans text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      OEM / Technology Partner Name *
                    </label>
                    <input
                      id="oem-name"
                      type="text"
                      value={oemName}
                      onChange={(e) => {
                        setOemName(e.target.value);
                        clearFieldError("oemName");
                      }}
                      placeholder="e.g. CrowdStrike, CyberArk, Netskope"
                      className={cn(
                        inputBaseClass,
                        fieldErrors.oemName ? inputErrorBorder : inputNormalBorder
                      )}
                    />
                    {fieldErrors.oemName && (
                      <p className="mt-1 font-sans text-xs text-rose-600 dark:text-rose-400">
                        {fieldErrors.oemName}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="oem-contact-email"
                      className="mb-1.5 block font-sans text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Primary Contact Email{" "}
                      <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <input
                      id="oem-contact-email"
                      type="email"
                      value={contactEmail}
                      onChange={(e) => {
                        setContactEmail(e.target.value);
                        clearFieldError("contactEmail");
                      }}
                      placeholder="e.g. alliances@vendor.com"
                      className={cn(
                        inputBaseClass,
                        fieldErrors.contactEmail ? inputErrorBorder : inputNormalBorder
                      )}
                    />
                    {fieldErrors.contactEmail && (
                      <p className="mt-1 font-sans text-xs text-rose-600 dark:text-rose-400">
                        {fieldErrors.contactEmail}
                      </p>
                    )}
                  </div>
                </div>

                {/* Brand Logo Uploader */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Brand Logo{" "}
                      <span className="font-normal text-slate-400">(PNG, JPG, WebP, GIF ≤ 5MB)</span>
                    </label>
                    <span className="font-mono text-[10px] text-slate-400">
                      Stored securely in GCP
                    </span>
                  </div>

                  <input
                    ref={logoInputRef}
                    type="file"
                    accept={LOGO_ACCEPT}
                    onChange={handleLogoFileChange}
                    className="hidden"
                    disabled={uploadingLogo || submitting}
                  />

                  {logoAsset ? (
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-white/15 dark:bg-black/30">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-12 w-24 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-2 dark:border-white/15 dark:bg-white/95">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={logoAsset.proxyUrl}
                            alt={oemName || "Uploaded OEM logo"}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-sans text-xs font-semibold text-slate-900 dark:text-white">
                            {logoAsset.originalName}
                          </p>
                          <p className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">
                            Uploaded • {formatBytes(logoAsset.sizeBytes)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          disabled={uploadingLogo || submitting}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-sans text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => setLogoAsset(null)}
                          disabled={uploadingLogo || submitting}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 font-sans text-xs font-medium text-rose-700 hover:bg-rose-500/20 dark:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="size-3" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      disabled={uploadingLogo || submitting}
                      className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-white/20 dark:bg-black/30 dark:hover:border-sky-400/50 dark:hover:bg-sky-500/5 cursor-pointer disabled:opacity-60"
                    >
                      {uploadingLogo ? (
                        <>
                          <Loader2 className="size-5 animate-spin text-indigo-600 dark:text-sky-400" />
                          <span className="font-mono text-xs text-indigo-600 dark:text-sky-300">
                            Uploading logo... {logoProgress}%
                          </span>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="size-5 text-indigo-600 dark:text-sky-400" />
                          <span className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Click to upload OEM Brand Logo
                          </span>
                          <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            PNG, JPG, WebP, or GIF up to 5MB
                          </span>
                        </>
                      )}
                    </button>
                  )}

                  {logoError && (
                    <p className="font-sans text-xs text-rose-600 dark:text-rose-400">{logoError}</p>
                  )}
                </div>

                {/* Details (Short Summary) */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="oem-details"
                      className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Details (Short Summary) *
                    </label>
                    <span className="font-mono text-[10px] text-slate-400">
                      {details.length} / 2000
                    </span>
                  </div>
                  <textarea
                    id="oem-details"
                    rows={4}
                    maxLength={2000}
                    value={details}
                    onChange={(e) => {
                      setDetails(e.target.value);
                      clearFieldError("details");
                    }}
                    placeholder="Summarize your core platform capabilities, target cybersecurity/cloud domains, and ideal enterprise use cases..."
                    className={cn(
                      inputBaseClass,
                      "resize-y",
                      fieldErrors.details ? inputErrorBorder : inputNormalBorder
                    )}
                  />
                  {fieldErrors.details && (
                    <p className="mt-1 font-sans text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.details}
                    </p>
                  )}
                </div>
              </div>

              {/* Section 2: PDF / Video / Media Documentation & Demo Video Flow Links */}
              <div className="rounded-2xl border border-slate-200/90 bg-white/92 p-6 sm:p-8 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#0b1430]/90 space-y-6">
                <div className="border-b border-slate-200/80 pb-3 dark:border-white/10">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-indigo-600 dark:text-sky-300">
                    Step 02 • Technical Collateral &amp; Demo Flows
                  </p>
                  <h2 className="mt-0.5 font-sans text-base font-bold text-slate-900 dark:text-white">
                    Documentation Uploads &amp; Demo Media Links
                  </h2>
                </div>

                {/* PDF / Video / Media Uploader */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200">
                      PDF / Video / Media Documentation{" "}
                      <span className="font-normal text-slate-400">
                        ({documentation.length}/10 files)
                      </span>
                    </label>
                    <span className="font-mono text-[10px] text-slate-400">
                      PDF ≤ 25MB • MP4/WebM ≤ 25MB • Images ≤ 10MB
                    </span>
                  </div>

                  <input
                    ref={docInputRef}
                    type="file"
                    multiple
                    accept={DOC_ACCEPT}
                    onChange={handleDocFilesChange}
                    className="hidden"
                    disabled={uploadingDoc || submitting || documentation.length >= 10}
                  />

                  <button
                    type="button"
                    onClick={() => docInputRef.current?.click()}
                    disabled={uploadingDoc || submitting || documentation.length >= 10}
                    className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center transition-colors hover:border-indigo-400 hover:bg-indigo-50/40 dark:border-white/20 dark:bg-black/30 dark:hover:border-sky-400/50 dark:hover:bg-sky-500/5 cursor-pointer disabled:opacity-60"
                  >
                    {uploadingDoc ? (
                      <>
                        <Loader2 className="size-5 animate-spin text-indigo-600 dark:text-sky-400" />
                        <span className="font-mono text-xs text-indigo-600 dark:text-sky-300">
                          Uploading documentation... {docProgress}%
                        </span>
                      </>
                    ) : (
                      <>
                        <Upload className="size-5 text-indigo-600 dark:text-sky-400" />
                        <span className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Upload Architecture PDFs, Datasheets, Videos, or Diagrams
                        </span>
                        <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                          Select one or multiple files to upload directly to GCP
                        </span>
                      </>
                    )}
                  </button>

                  {docError && (
                    <p className="font-sans text-xs text-rose-600 dark:text-rose-400">{docError}</p>
                  )}

                  {documentation.length > 0 && (
                    <ul className="space-y-2">
                      {documentation.map((doc, idx) => (
                        <li
                          key={`${doc.gcsPath}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/80 px-3.5 py-2.5 dark:border-white/10 dark:bg-black/30"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {doc.kind === "PDF" ? (
                              <FileText className="size-4 shrink-0 text-rose-600 dark:text-rose-400" />
                            ) : doc.kind === "VIDEO" ? (
                              <Film className="size-4 shrink-0 text-indigo-600 dark:text-sky-400" />
                            ) : (
                              <ImageIcon className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-sans text-xs font-medium text-slate-900 dark:text-white">
                                {doc.name}
                              </p>
                              <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                                {doc.kind} • {formatBytes(doc.sizeBytes)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <a
                              href={doc.proxyUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 font-mono text-[10px] text-indigo-600 hover:bg-slate-100 dark:border-white/15 dark:bg-white/5 dark:text-sky-300"
                            >
                              <span>Preview</span>
                              <ExternalLink className="size-2.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                setDocumentation((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label={`Remove ${doc.name}`}
                              className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Demo Video Flow / Media Links */}
                <div className="space-y-3 border-t border-slate-200/80 pt-5 dark:border-white/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Demo Video Flow / Media Links
                      </label>
                      <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        Add YouTube, Vimeo, interactive sandbox, or hosted media links
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addDemoLinkRow}
                      disabled={demoLinks.length >= 10 || submitting}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 font-sans text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25 cursor-pointer"
                    >
                      <Plus className="size-3.5" />
                      <span>Add Link</span>
                    </button>
                  </div>

                  {demoLinks.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-4 text-center font-sans text-xs text-slate-500 dark:border-white/10 dark:bg-black/20 dark:text-slate-400">
                      No external demo video or walkthrough links added yet. Click{" "}
                      <strong className="text-slate-700 dark:text-slate-200">Add Link</strong> to include one.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {demoLinks.map((link, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200/90 bg-slate-50/75 p-3.5 dark:border-white/10 dark:bg-black/30 space-y-2.5"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                            <div className="sm:col-span-4 min-w-0">
                              <input
                                type="text"
                                value={link.title}
                                onChange={(e) => updateDemoLinkRow(idx, "title", e.target.value)}
                                placeholder="Title (e.g. Zero Trust Demo Flow)"
                                className={cn(
                                  inputBaseClass,
                                  "py-2 text-xs",
                                  fieldErrors[`demoLinks.${idx}.title`]
                                    ? inputErrorBorder
                                    : inputNormalBorder
                                )}
                              />
                              {fieldErrors[`demoLinks.${idx}.title`] && (
                                <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                                  {fieldErrors[`demoLinks.${idx}.title`]}
                                </p>
                              )}
                            </div>

                            <div className="sm:col-span-5 min-w-0">
                              <div className="relative">
                                <Link2 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
                                <input
                                  type="url"
                                  value={link.url}
                                  onChange={(e) => updateDemoLinkRow(idx, "url", e.target.value)}
                                  placeholder="https://youtube.com/... or https://..."
                                  className={cn(
                                    inputBaseClass,
                                    "py-2 pl-8 text-xs font-mono",
                                    fieldErrors[`demoLinks.${idx}.url`]
                                      ? inputErrorBorder
                                      : inputNormalBorder
                                  )}
                                />
                              </div>
                              {fieldErrors[`demoLinks.${idx}.url`] && (
                                <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">
                                  {fieldErrors[`demoLinks.${idx}.url`]}
                                </p>
                              )}
                            </div>

                            <div className="sm:col-span-3 flex items-start gap-2">
                              <select
                                value={link.type}
                                onChange={(e) => updateDemoLinkRow(idx, "type", e.target.value)}
                                className={cn(
                                  inputBaseClass,
                                  "py-2 text-xs cursor-pointer",
                                  inputNormalBorder
                                )}
                              >
                                {OEM_DEMO_LINK_TYPES.map((t) => (
                                  <option
                                    key={t}
                                    value={t}
                                    className="bg-white text-slate-900 dark:bg-[#0b1430] dark:text-white"
                                  >
                                    {t}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => removeDemoLinkRow(idx)}
                                aria-label="Remove demo link"
                                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-400 hover:border-rose-300 hover:text-rose-600 dark:border-white/15 dark:bg-white/5 dark:hover:text-rose-400 cursor-pointer shrink-0"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Section 3: Comments & Requests */}
              <div className="rounded-2xl border border-slate-200/90 bg-white/92 p-6 sm:p-8 shadow-xs backdrop-blur-md dark:border-white/10 dark:bg-[#0b1430]/90 space-y-5">
                <div className="border-b border-slate-200/80 pb-3 dark:border-white/10">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-indigo-600 dark:text-sky-300">
                    Step 03 • Notes &amp; Enablement Requests
                  </p>
                  <h2 className="mt-0.5 font-sans text-base font-bold text-slate-900 dark:text-white">
                    Comments &amp; CoE Lab Requests
                  </h2>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="oem-comments"
                      className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Comments{" "}
                      <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <span className="font-mono text-[10px] text-slate-400">
                      {comments.length} / 3000
                    </span>
                  </div>
                  <textarea
                    id="oem-comments"
                    rows={3}
                    maxLength={3000}
                    value={comments}
                    onChange={(e) => {
                      setComments(e.target.value);
                      clearFieldError("comments");
                    }}
                    placeholder="Share integration notes, multi-vendor stack pairings, target verticals, or licensing prerequisites..."
                    className={cn(
                      inputBaseClass,
                      "resize-y",
                      fieldErrors.comments ? inputErrorBorder : inputNormalBorder
                    )}
                  />
                  {fieldErrors.comments && (
                    <p className="mt-1 font-sans text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.comments}
                    </p>
                  )}
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="oem-requests"
                      className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      Requests{" "}
                      <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <span className="font-mono text-[10px] text-slate-400">
                      {requests.length} / 3000
                    </span>
                  </div>
                  <textarea
                    id="oem-requests"
                    rows={3}
                    maxLength={3000}
                    value={requests}
                    onChange={(e) => {
                      setRequests(e.target.value);
                      clearFieldError("requests");
                    }}
                    placeholder="Specify CoE sandbox VMs, cloud tenant access, joint PoV timelines, or enablement workshops requested..."
                    className={cn(
                      inputBaseClass,
                      "resize-y",
                      fieldErrors.requests ? inputErrorBorder : inputNormalBorder
                    )}
                  />
                  {fieldErrors.requests && (
                    <p className="mt-1 font-sans text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.requests}
                    </p>
                  )}
                </div>

                {/* Privacy Policy Acceptance (required; timestamp & version assigned server-side) */}
                <div>
                  <label
                    htmlFor="oem-privacy-policy"
                    className={cn(
                      "flex items-start gap-3 rounded-xl border px-4 py-3 font-sans text-xs leading-relaxed transition-colors cursor-pointer",
                      fieldErrors.privacyPolicyAccepted
                        ? "border-rose-400 bg-rose-50/50 text-slate-700 dark:border-rose-500/60 dark:bg-rose-500/10 dark:text-slate-200"
                        : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-[#0b63d6]/50 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-sky-400/40"
                    )}
                  >
                    <input
                      type="checkbox"
                      id="oem-privacy-policy"
                      checked={privacyPolicyAccepted}
                      onChange={(e) => {
                        setPrivacyPolicyAccepted(e.target.checked);
                        clearFieldError("privacyPolicyAccepted");
                      }}
                      className="mt-0.5 size-4 shrink-0 rounded border-slate-300 text-[#0b63d6] focus:ring-[#0b63d6] dark:border-white/20 dark:bg-slate-900 accent-[#0b63d6] cursor-pointer"
                    />
                    <span>
                      I have read and accept the{" "}
                      <Link
                        href="/privacy-policy"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-[#0b63d6] underline underline-offset-2 hover:text-[#071a5c] dark:text-sky-300 dark:hover:text-sky-200"
                      >
                        iValue COE Privacy Policy
                      </Link>
                      . <span className="text-rose-500">*</span>
                    </span>
                  </label>
                  {fieldErrors.privacyPolicyAccepted && (
                    <p className="mt-1 font-sans text-xs text-rose-600 dark:text-rose-400">
                      {fieldErrors.privacyPolicyAccepted}
                    </p>
                  )}
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-5 dark:border-white/10">
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={submitting || uploadingLogo || uploadingDoc}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-sans text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="size-3.5 text-slate-400" />
                    <span>Reset Form</span>
                  </button>

                  <button
                    type="submit"
                    disabled={submitting || uploadingLogo || uploadingDoc}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-gradient px-6 py-2.5 font-sans text-xs sm:text-sm font-semibold text-white shadow-md shadow-indigo-600/20 hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        <span>Submitting Onboarding...</span>
                      </>
                    ) : (
                      <>
                        <Send className="size-3.5" />
                        <span>Submit OEM Onboarding</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
