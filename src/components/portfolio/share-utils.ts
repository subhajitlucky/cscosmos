import { renderQrSvg } from "@/lib/qr";

function sanitizeFilenamePart(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return cleaned || "portfolio";
}

/** Copy text using the async Clipboard API with a textarea fallback. */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  let succeeded = false;
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      succeeded = true;
    }
  } catch {
    succeeded = false;
  }
  if (succeeded) return true;

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  try {
    succeeded = document.execCommand("copy");
  } catch {
    succeeded = false;
  }
  document.body.removeChild(textarea);
  return succeeded;
}

/** Trigger a client-side file download from text content. */
export function downloadTextFile(filename: string, content: string, mimeType: string): boolean {
  if (typeof window === "undefined" || typeof document === "undefined" || typeof URL === "undefined") {
    return false;
  }
  try {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

/** Generate and download an SVG QR code for the published portfolio URL. */
export function downloadPortfolioQrSvg(options: {
  publicUrl: string;
  handle: string;
  displayName?: string;
}): boolean {
  const title = options.displayName?.trim()
    ? `QR code for ${options.displayName.trim()}'s CSCosmos skill portfolio`
    : `QR code for @${options.handle} on CSCosmos`;
  try {
    const svg = renderQrSvg(options.publicUrl, { title, moduleSize: 8 });
    const filename = `cscosmos-portfolio-${sanitizeFilenamePart(options.handle)}-qr.svg`;
    return downloadTextFile(filename, svg, "image/svg+xml;charset=utf-8");
  } catch {
    return false;
  }
}

/** Build a data URL preview of the QR SVG (used in the share panel). */
export function qrPreviewDataUrl(publicUrl: string, moduleSize = 4): string {
  try {
    const svg = renderQrSvg(publicUrl, { moduleSize });
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  } catch {
    return "";
  }
}

/** Short, safe label describing where a report link points without dumping huge share tokens. */
export function describeReportLinkUrl(url: string): string {
  if (url.startsWith("/mock-interview/studio/report#r=")) {
    return "CSCosmos Mock Interview Studio share link (self-reported)";
  }
  try {
    const parsed = new URL(url);
    const path = parsed.pathname === "/" ? "" : parsed.pathname;
    const label = `${parsed.hostname}${path}`;
    return label.length > 72 ? `${label.slice(0, 69)}…` : label;
  } catch {
    return "Report link";
  }
}

export function formatIsoDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}
