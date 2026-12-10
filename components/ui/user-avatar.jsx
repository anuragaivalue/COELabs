"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Extracts clean 1-2 character uppercase initials from a display name or email.
 */
function getAvatarInitials(name) {
  const cleaned = String(name || "").trim();
  if (!cleaned) return "U";

  // If an email is passed as fallback name, derive initials from the local part
  const base = cleaned.includes("@") ? cleaned.split("@")[0] : cleaned;
  const parts = base.split(/[\s._-]+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
}

/**
 * Normalizes an avatar image URL and rejects empty/placeholder sentinel values.
 */
function normalizeAvatarSrc(src) {
  const trimmed = String(src || "").trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === "null" || lower === "undefined" || lower === "none" || lower === "n/a") {
    return null;
  }
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:image/")
  ) {
    return trimmed;
  }
  return null;
}

/**
 * Reusable Circular User Avatar (`components/ui/user-avatar.jsx`)
 * --------------------------------------------------------------------------
 * - Sets `referrerPolicy="no-referrer"` so Google OAuth (`lh3.googleusercontent.com`)
 *   and external OAuth avatar hosts load reliably from localhost and production.
 * - Tracks failed URLs cleanly in React state so broken/403/404 images never show
 *   a broken-image icon or clipped `alt` text — seamlessly rendering centered initials.
 */
export function UserAvatar({
  src,
  name = "User",
  className,
  textClassName,
}) {
  const cleanSrc = normalizeAvatarSrc(src);
  const [failedSrc, setFailedSrc] = useState(null);

  const showImage = Boolean(cleanSrc) && failedSrc !== cleanSrc;
  const initials = getAvatarInitials(name);

  return (
    <div
      className={cn(
        "relative flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none",
        className
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cleanSrc}
          alt={name || "User avatar"}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(cleanSrc)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "font-sans font-semibold leading-none tracking-tight",
            textClassName
          )}
        >
          {initials}
        </span>
      )}
    </div>
  );
}
