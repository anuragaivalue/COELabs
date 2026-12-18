/**
 * Text Standardizer – Admin Page (Server Component)
 * Guards access via RBAC (`admin.new_content`), loads scoped OEM list, and renders <Workbench />.
 */

import { requirePagePermission } from "@/lib/rbac-server";
import { getActiveAssignedContentIds } from "@/lib/product-access";
import {
  TEXT_STD_DEFAULT_PRESET,
  TEXT_STD_RESET_PRESET,
  textStdCfg,
  textStdFonts,
  textStdLimits,
  textStdPresets,
  textStdProcessingSteps,
} from "@/lib/text-standardizer/config.js";
import { getOemList } from "@/lib/text-standardizer/db.js";
import { Workbench } from "@/components/text-standardizer/Workbench";

export const metadata = {
  title: "Text Standardizer | iValue CoE Admin",
};

export const dynamic = "force-dynamic";

export default async function TextStandardizerPage() {
  const auth = await requirePagePermission(null, "admin.new_content");
  const role = String(auth?.user?.role || "").toLowerCase();
  const scopedContentIds =
    role === "content reviewer" ? await getActiveAssignedContentIds(auth.user.id) : null;

  let oemList = [];
  let oemListError = null;
  try {
    oemList = await getOemList(scopedContentIds);
  } catch (err) {
    oemListError = err?.message || "Failed to retrieve OEM records from database.";
  }

  const boot = {
    apiBase: "/api/admin/text-standardizer",
    presets: textStdPresets(),
    defaultPreset: TEXT_STD_DEFAULT_PRESET,
    resetPreset: TEXT_STD_RESET_PRESET,
    fonts: textStdFonts(),
    steps: textStdProcessingSteps(),
    limits: textStdLimits(),
    maxUploadBytes: Number(textStdCfg("max_upload_bytes")),
    maxRequestBytes: Number(textStdCfg("max_request_bytes")),
    oemList,
    oemListError,
  };

  return <Workbench boot={boot} />;
}
