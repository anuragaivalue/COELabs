import React from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ShieldAlert } from "lucide-react";
import { loadContentEditorPreviewRecord } from "@/lib/content-editor-server";
import ContentWebViewClient from "@/components/admin/content-editor/content-web-view-client";

export const dynamic = "force-dynamic";

export default async function ContentEditorWebViewPage({ params }) {
  const { id } = await params;
  const result = await loadContentEditorPreviewRecord(id);

  if (!result.ok) {
    const isForbidden = result.status === 401 || result.status === 403;
    return (
      <div className="mx-auto max-w-xl my-12 rounded-2xl border border-neutral-200 dark:border-white/10 bg-white/80 dark:bg-black/30 p-8 text-center space-y-4 backdrop-blur-sm">
        {isForbidden ? (
          <ShieldAlert className="mx-auto size-10 text-rose-500" />
        ) : (
          <AlertCircle className="mx-auto size-10 text-amber-500" />
        )}
        <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">
          {isForbidden ? `Access Denied (${result.status})` : "Content Unavailable"}
        </h1>
        <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300">
          {result.message}
        </p>
        <div className="pt-2">
          <Link
            href="/dashboard/admin/content-editor"
            className="inline-flex items-center gap-1.5 rounded-[12px] bg-neutral-900 dark:bg-white px-4 py-2 text-xs font-semibold text-white dark:text-neutral-900 hover:opacity-90 transition-opacity"
          >
            <ArrowLeft className="size-3.5" />
            <span>Back to Content Editor</span>
          </Link>
        </div>
      </div>
    );
  }

  return <ContentWebViewClient record={result.record} />;
}
