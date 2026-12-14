"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Card } from "@/components/ui/card";
import {
  COUNTERPART_TIMEZONES,
  getMinAccessDate,
  requestAccessSchema
} from "@/lib/validations/request-access";
import { PRIVACY_POLICY_PATH } from "@/lib/privacy-policy";
import {
  ArrowLeft,
  KeyRound,
  User,
  Mail,
  Building2,
  Globe2,
  Clock,
  CalendarCheck,
  CalendarX,
  Target,
  PlayCircle,
  ClipboardCheck,
  MessageSquareText,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Layers
} from "lucide-react";

const INITIAL_FORM = {
  userName: "",
  userEmail: "",
  organizationName: "",
  countryName: "",
  timezone: "",
  startDate: "",
  endDate: "",
  accessType: "",
  comments: "",
  contentID: "",
  contentIdKey: "",
  privacyPolicyAccepted: false
};

function RequestAccessContent() {
  const router = useRouter();
  const [minDate, setMinDate] = useState("");
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [urlContentParams, setUrlContentParams] = useState({
    contentID: "",
    contentIdKey: ""
  });
  const [selectedSolution, setSelectedSolution] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!active) return;
      setMinDate(getMinAccessDate());

      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const cParam = (params.get("c") || params.get("contentID") || "").trim();
        const contentKeyParam = (
          params.get("contentKey") ||
          params.get("contentIdKey") ||
          ""
        ).trim();

        if (cParam || contentKeyParam) {
          setUrlContentParams({
            contentID: cParam,
            contentIdKey: contentKeyParam
          });
          setFormData((prev) => ({
            ...prev,
            contentID: cParam,
            contentIdKey: contentKeyParam
          }));
        }

        const stackParam = params.get("stack");
        const migrationParam = params.get("migration");
        const blueprintParam = params.get("blueprint");
        const oemParam = params.get("oem");
        const solutionParam = params.get("solution");

        let prefillNote = "";
        if (oemParam && solutionParam) {
          prefillNote = `Requesting lab access for ${oemParam} - ${solutionParam}.`;
        } else if (stackParam) {
          prefillNote = `Requesting lab access for ${stackParam}.`;
        } else if (blueprintParam) {
          prefillNote = `Requesting lab access for ${blueprintParam}.`;
        } else if (migrationParam) {
          const formatted = migrationParam
            .split("-")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
          prefillNote = `Requesting lab access for migration evaluation: ${formatted}.`;
        }

        if (prefillNote) {
          setFormData((prev) =>
            prev.comments ? prev : { ...prev, comments: prefillNote }
          );
        }

        // Fetch read-only solution metadata when contentKey is present to show a clean context badge
        if (contentKeyParam) {
          fetch(`/api/marketplace/content/${encodeURIComponent(contentKeyParam)}`, {
            method: "GET",
            cache: "no-store",
            signal: controller.signal
          })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
              if (active && data?.success && data?.solution) {
                setSelectedSolution({
                  id: data.solution.id,
                  idKey: data.solution.idKey,
                  oem: data.solution.oem,
                  head: data.solution.head
                });
                // Backfill numeric contentID from DB if URL only supplied contentKey
                if (!cParam && data.solution.id) {
                  const resolvedId = String(data.solution.id);
                  setUrlContentParams((prev) => ({ ...prev, contentID: resolvedId }));
                  setFormData((prev) =>
                    prev.contentID ? prev : { ...prev, contentID: resolvedId }
                  );
                }
              }
            })
            .catch(() => {
              // Non-blocking: form still submits with URL c & contentKey params
            });
        }
      }
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const handleFieldChange = (field, value) => {
    setFormData((prev) => {
      const next = { ...prev, [field]: value };
      // Keep endDate synced if startDate moves past current endDate
      if (field === "startDate" && next.endDate && value && next.endDate < value) {
        next.endDate = value;
      }
      return next;
    });

    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
    if (serverError) setServerError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    // Client-side Zod validation matching backend schema
    const clientValidation = requestAccessSchema.safeParse(formData);
    if (!clientValidation.success) {
      setFieldErrors(clientValidation.error.flatten().fieldErrors);
      setServerError("Please correct the highlighted fields below.");
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await fetch("/api/request-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clientValidation.data)
      });

      const data = await response.json();

      if (!response.ok || !data?.success) {
        if (data?.errors && typeof data.errors === "object") {
          setFieldErrors(data.errors);
        }
        setServerError(
          data?.message || "Unable to submit your request. Please try again."
        );
        return;
      }

      setSubmittedRecord({
        id: data.id,
        userName: clientValidation.data.userName,
        userEmail: clientValidation.data.userEmail,
        accessType: clientValidation.data.accessType,
        startDate: clientValidation.data.startDate,
        endDate: clientValidation.data.endDate,
        contentID: data.contentID || clientValidation.data.contentID || "",
        contentIdKey: data.contentIdKey || clientValidation.data.contentIdKey || "",
        message: data.message
      });
    } catch {
      setServerError(
        "Network error while submitting your request. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFormData({
      ...INITIAL_FORM,
      contentID: urlContentParams.contentID,
      contentIdKey: urlContentParams.contentIdKey
    });
    setFieldErrors({});
    setServerError("");
    setSubmittedRecord(null);
  };

  const selectedSolutionLabel = selectedSolution
    ? selectedSolution.head &&
      selectedSolution.head.toLowerCase() !==
        String(selectedSolution.oem || "").toLowerCase()
      ? `${selectedSolution.oem} — ${selectedSolution.head}`
      : selectedSolution.oem || selectedSolution.head
    : "";

  const inputBaseClass =
    "w-full rounded-xl border bg-neutral-50/80 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 dark:bg-neutral-800/80 dark:text-white dark:placeholder:text-neutral-500 dark:focus:bg-neutral-900 transition-colors";

  const getInputClass = (field) =>
    `${inputBaseClass} ${
      fieldErrors[field]
        ? "border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500/80"
        : "border-neutral-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-white/15 dark:focus:border-indigo-400"
    }`;

  const hasProductParams = Boolean(
    urlContentParams.contentID || urlContentParams.contentIdKey
  );

  const handleGoBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    if (urlContentParams.contentIdKey) {
      router.push(
        `/portal/marketplace/${encodeURIComponent(urlContentParams.contentIdKey)}`
      );
      return;
    }
    router.push(hasProductParams ? "/portal/marketplace" : "/");
  };

  return (
    <div className="relative isolate min-h-screen flex flex-col bg-background text-foreground transition-colors duration-300">
      <Navbar />

      <main className="flex-1 py-10 sm:py-14 md:py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          {/* Back Navigation */}
          <div className="mb-6">
            <button
              type="button"
              onClick={handleGoBack}
              className="inline-flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-neutral-700 shadow-sm hover:bg-neutral-100 dark:border-white/10 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <ArrowLeft className="size-3.5" />
              <span>{hasProductParams ? "Back to Product Page" : "Back"}</span>
            </button>
          </div>

          {/* Counterpart-Matched Request Lab Access Card */}
          <Card className="overflow-hidden border border-neutral-200/90 dark:border-white/10 bg-white dark:bg-neutral-900 shadow-xl rounded-2xl p-0">
            {/* Header Banner matching iValue Design Kit bg-brand-gradient + bg-grid */}
            <div className="relative overflow-hidden border-b border-slate-200/80 dark:border-indigo-400/20 bg-brand-gradient px-6 py-5 sm:px-8 sm:py-6">
              <div className="pointer-events-none absolute inset-0 bg-grid opacity-80" />
              <div className="relative flex items-center gap-3.5">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 shadow-sm backdrop-blur-xs">
                  <KeyRound className="size-5" />
                </div>
                <div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Request Lab Access
                  </h1>
                  <p className="mt-0.5 text-xs sm:text-sm text-sky-100 font-sans">
                    iValue Virtual Labs CoE
                  </p>
                </div>
              </div>
            </div>

            {/* Form Body matching counterpart .ovw-modal-body */}
            <div className="p-6 sm:p-8">
              {submittedRecord ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <div className="flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                    <CheckCircle2 className="size-9" />
                  </div>
                  <span className="mt-4 font-display text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                    Request Sent {submittedRecord.id ? `• Request #${submittedRecord.id}` : ""}
                  </span>
                  <h2 className="mt-2 font-sans text-2xl font-bold text-neutral-900 dark:text-white">
                    Lab Access Request Received
                  </h2>
                  <p className="mt-3 max-w-md text-sm text-neutral-600 dark:text-neutral-400 font-sans leading-relaxed">
                    Thank you, <strong>{submittedRecord.userName}</strong>.{" "}
                    {submittedRecord.message}
                  </p>

                  <div className="mt-6 w-full max-w-md rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-neutral-800/60 p-4 text-left text-xs space-y-1.5 text-neutral-700 dark:text-neutral-300">
                    {(selectedSolutionLabel || submittedRecord.contentID) && (
                      <p>
                        <span className="font-semibold text-neutral-900 dark:text-white">Solution:</span>{" "}
                        {selectedSolutionLabel || `Lab ID #${submittedRecord.contentID}`}
                      </p>
                    )}
                    <p>
                      <span className="font-semibold text-neutral-900 dark:text-white">Email:</span>{" "}
                      {submittedRecord.userEmail}
                    </p>
                    <p>
                      <span className="font-semibold text-neutral-900 dark:text-white">Access Purpose:</span>{" "}
                      {submittedRecord.accessType}
                    </p>
                    <p>
                      <span className="font-semibold text-neutral-900 dark:text-white">Requested Window:</span>{" "}
                      {submittedRecord.startDate} to {submittedRecord.endDate}
                    </p>
                  </div>

                  <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleReset}
                      className="rounded-xl bg-neutral-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-black dark:bg-white dark:text-black dark:hover:bg-neutral-200 transition-colors cursor-pointer"
                    >
                      Submit Another Request
                    </button>
                    <Link
                      href="/portal/marketplace"
                      className="rounded-xl border border-neutral-300 px-5 py-2.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-100 dark:border-white/15 dark:text-neutral-200 dark:hover:bg-neutral-800 transition-colors"
                    >
                      Explore Marketplace
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <p className="mb-6 text-sm text-neutral-600 dark:text-neutral-400 font-sans leading-relaxed">
                    Fill out the form below to request access to our lab environment. Our team will review your request and get back to you within 24-48 hours.
                  </p>

                  {(selectedSolutionLabel || formData.contentID || formData.contentIdKey) && (
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-500/30 bg-indigo-50/70 px-4 py-3 text-xs dark:border-indigo-400/25 dark:bg-indigo-500/10">
                      <div className="flex items-center gap-2 min-w-0">
                        <Layers className="size-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        <span className="font-semibold text-neutral-700 dark:text-neutral-300 shrink-0">
                          Requesting Access For:
                        </span>
                        <span className="font-bold text-neutral-900 dark:text-white truncate">
                          {selectedSolutionLabel || `Lab ID #${formData.contentID}`}
                        </span>
                      </div>
                      {formData.contentID && (
                        <span className="rounded-md bg-white/80 dark:bg-neutral-900/70 border border-indigo-500/25 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-800 dark:text-indigo-300 shrink-0">
                          ID #{formData.contentID}
                        </span>
                      )}
                    </div>
                  )}

                  {serverError && (
                    <div
                      role="alert"
                      className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-300"
                    >
                      <AlertCircle className="mt-0.5 size-4 shrink-0" />
                      <span>{serverError}</span>
                    </div>
                  )}

                  <form
                    id="addUserRequest"
                    onSubmit={handleSubmit}
                    noValidate
                    className="space-y-5"
                  >
                    {/* Row 1: Full Name & Email Address */}
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div>
                        <label
                          htmlFor="requestedUserName"
                          className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                        >
                          <User className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span>Full Name</span>
                        </label>
                        <input
                          type="text"
                          id="requestedUserName"
                          name="userName"
                          required
                          value={formData.userName}
                          onChange={(e) => handleFieldChange("userName", e.target.value)}
                          placeholder="Enter your full name"
                          className={getInputClass("userName")}
                        />
                        {fieldErrors.userName?.[0] && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {fieldErrors.userName[0]}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="requestedEmail"
                          className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                        >
                          <Mail className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span>Email Address</span>
                        </label>
                        <input
                          type="email"
                          id="requestedEmail"
                          name="userEmail"
                          required
                          value={formData.userEmail}
                          onChange={(e) => handleFieldChange("userEmail", e.target.value)}
                          placeholder="your.email@company.com"
                          className={getInputClass("userEmail")}
                        />
                        {fieldErrors.userEmail?.[0] && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {fieldErrors.userEmail[0]}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Row 2: Organization Name */}
                    <div>
                      <label
                        htmlFor="requestedOrganizationName"
                        className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                      >
                        <Building2 className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Organization Name</span>
                      </label>
                      <input
                        type="text"
                        id="requestedOrganizationName"
                        name="organizationName"
                        required
                        value={formData.organizationName}
                        onChange={(e) =>
                          handleFieldChange("organizationName", e.target.value)
                        }
                        placeholder="Your company name"
                        className={getInputClass("organizationName")}
                      />
                      {fieldErrors.organizationName?.[0] && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                          {fieldErrors.organizationName[0]}
                        </p>
                      )}
                    </div>

                    {/* Row 3: Country Name */}
                    <div>
                      <label
                        htmlFor="requestedCountryName"
                        className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                      >
                        <Globe2 className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Country Name</span>
                      </label>
                      <input
                        type="text"
                        id="requestedCountryName"
                        name="countryName"
                        required
                        value={formData.countryName}
                        onChange={(e) => handleFieldChange("countryName", e.target.value)}
                        placeholder="Your country name"
                        className={getInputClass("countryName")}
                      />
                      {fieldErrors.countryName?.[0] && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                          {fieldErrors.countryName[0]}
                        </p>
                      )}
                    </div>

                    {/* Row 4: Timezone */}
                    <div>
                      <label
                        htmlFor="requestedTimezone"
                        className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                      >
                        <Clock className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Timezone</span>
                      </label>
                      <select
                        id="requestedTimezone"
                        name="timezone"
                        required
                        value={formData.timezone}
                        onChange={(e) => handleFieldChange("timezone", e.target.value)}
                        className={getInputClass("timezone")}
                      >
                        <option value="">Select Timezone</option>
                        {COUNTERPART_TIMEZONES.map((tz) => (
                          <option key={tz} value={tz.trim()}>
                            {tz}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.timezone?.[0] && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                          {fieldErrors.timezone[0]}
                        </p>
                      )}
                    </div>

                    {/* Row 5: Access Start Date & Access End Date */}
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div>
                        <label
                          htmlFor="startDate"
                          className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                        >
                          <CalendarCheck className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span>Access Start Date</span>
                        </label>
                        <input
                          type="date"
                          id="startDate"
                          name="startDate"
                          required
                          min={minDate}
                          value={formData.startDate}
                          onChange={(e) => handleFieldChange("startDate", e.target.value)}
                          className={getInputClass("startDate")}
                        />
                        {fieldErrors.startDate?.[0] && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {fieldErrors.startDate[0]}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="endDate"
                          className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                        >
                          <CalendarX className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                          <span>Access End Date</span>
                        </label>
                        <input
                          type="date"
                          id="endDate"
                          name="endDate"
                          required
                          min={formData.startDate || minDate}
                          value={formData.endDate}
                          onChange={(e) => handleFieldChange("endDate", e.target.value)}
                          className={getInputClass("endDate")}
                        />
                        {fieldErrors.endDate?.[0] && (
                          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                            {fieldErrors.endDate[0]}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Row 6: Access Purpose (Demo / Evaluation radio toggle) */}
                    <div>
                      <span className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                        <Target className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Access Purpose</span>
                      </span>
                      <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Access Purpose">
                        <label
                          htmlFor="accessTypeDemo"
                          className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer select-none ${
                            formData.accessType === "Demo"
                              ? "border-indigo-600 bg-indigo-50 text-indigo-800 shadow-sm ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300"
                              : fieldErrors.accessType
                                ? "border-red-400 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-red-500/70 dark:bg-neutral-800/70 dark:text-neutral-200"
                                : "border-neutral-300 bg-neutral-50/80 text-neutral-700 hover:border-indigo-500/60 hover:bg-indigo-50/40 dark:border-white/15 dark:bg-neutral-800/80 dark:text-neutral-200 dark:hover:border-indigo-400/50"
                          }`}
                        >
                          <input
                            type="radio"
                            id="accessTypeDemo"
                            name="accessType"
                            value="Demo"
                            checked={formData.accessType === "Demo"}
                            onChange={(e) => handleFieldChange("accessType", e.target.value)}
                            className="sr-only"
                            required
                          />
                          <PlayCircle className="size-4" />
                          <span>Demo</span>
                        </label>

                        <label
                          htmlFor="accessTypeEval"
                          className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer select-none ${
                            formData.accessType === "Evaluation"
                              ? "border-indigo-600 bg-indigo-50 text-indigo-800 shadow-sm ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300"
                              : fieldErrors.accessType
                                ? "border-red-400 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-red-500/70 dark:bg-neutral-800/70 dark:text-neutral-200"
                                : "border-neutral-300 bg-neutral-50/80 text-neutral-700 hover:border-indigo-500/60 hover:bg-indigo-50/40 dark:border-white/15 dark:bg-neutral-800/80 dark:text-neutral-200 dark:hover:border-indigo-400/50"
                          }`}
                        >
                          <input
                            type="radio"
                            id="accessTypeEval"
                            name="accessType"
                            value="Evaluation"
                            checked={formData.accessType === "Evaluation"}
                            onChange={(e) => handleFieldChange("accessType", e.target.value)}
                            className="sr-only"
                          />
                          <ClipboardCheck className="size-4" />
                          <span>Evaluation</span>
                        </label>
                      </div>
                      {fieldErrors.accessType?.[0] && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                          {fieldErrors.accessType[0]}
                        </p>
                      )}
                    </div>

                    {/* Row 7: Reason for Access */}
                    <div>
                      <label
                        htmlFor="requestedComments"
                        className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                      >
                        <MessageSquareText className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Reason for Access</span>
                      </label>
                      <textarea
                        id="requestedComments"
                        name="comments"
                        rows={4}
                        required
                        value={formData.comments}
                        onChange={(e) => handleFieldChange("comments", e.target.value)}
                        placeholder="Please describe why you need lab access and what you plan to evaluate..."
                        className={getInputClass("comments")}
                      />
                      {fieldErrors.comments?.[0] && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                          {fieldErrors.comments[0]}
                        </p>
                      )}
                    </div>

                    {/* Privacy Policy Acceptance (required; timestamp & version recorded server-side) */}
                    <div>
                      <label
                        htmlFor="requestPrivacyPolicy"
                        className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-xs leading-relaxed transition-colors cursor-pointer ${
                          fieldErrors.privacyPolicyAccepted
                            ? "border-red-400 bg-red-50/40 text-neutral-700 dark:border-red-500/70 dark:bg-red-500/10 dark:text-neutral-200"
                            : "border-neutral-200 bg-neutral-50/70 text-neutral-700 hover:border-indigo-400/60 dark:border-white/10 dark:bg-neutral-800/60 dark:text-neutral-200 dark:hover:border-sky-400/40"
                        }`}
                      >
                        <input
                          type="checkbox"
                          id="requestPrivacyPolicy"
                          name="privacyPolicyAccepted"
                          checked={Boolean(formData.privacyPolicyAccepted)}
                          onChange={(e) =>
                            handleFieldChange("privacyPolicyAccepted", e.target.checked)
                          }
                          className="mt-0.5 size-4 shrink-0 rounded border-neutral-300 text-indigo-600 focus:ring-indigo-500 dark:border-white/20 dark:bg-neutral-900 accent-indigo-600 cursor-pointer"
                        />
                        <span>
                          I have read and accept the{" "}
                          <Link
                            href={PRIVACY_POLICY_PATH}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-indigo-700 underline underline-offset-2 hover:text-indigo-800 dark:text-sky-300 dark:hover:text-sky-200"
                          >
                            iValue COE Privacy Policy
                          </Link>
                          . <span className="text-red-500">*</span>
                        </span>
                      </label>
                      {fieldErrors.privacyPolicyAccepted?.[0] && (
                        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                          {fieldErrors.privacyPolicyAccepted[0]}
                        </p>
                      )}
                    </div>

                    {/* Centered Submit CTA matching counterpart #buttonDiv */}
                    <div className="pt-2 text-center" id="buttonDiv">
                      <button
                        type="submit"
                        id="submitRequest"
                        disabled={submitting}
                        className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-xl bg-brand-gradient px-8 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:brightness-110 active:scale-[0.99] focus:outline-none focus:ring-4 focus:ring-indigo-200 dark:focus:ring-sky-500/30 disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="size-4 animate-spin" />
                            <span>Submitting...</span>
                          </>
                        ) : (
                          <>
                            <Send className="size-4" />
                            <span>Submit Request</span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function RequestAccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <RequestAccessContent />
    </Suspense>
  );
}
