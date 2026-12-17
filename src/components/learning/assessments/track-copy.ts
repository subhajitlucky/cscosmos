/**
 * Concise editorial copy for the assessment tracks. Keeps the shared
 * assessment data in `@/lib/assessments` untouched while giving the hub and
 * runner a short one-line summary.
 */
export const TRACK_SUMMARIES: Record<string, string> = {
  "core-cs-foundations":
    "Number systems, digital logic, CPU architecture, and memory layout.",
  "operating-systems-networks":
    "Processes, scheduling, virtual memory, file systems, and routing.",
  "programming-databases":
    "Program execution, C memory semantics, SQL modeling, and transactions.",
  "web-security-protocols":
    "HTTP, TLS, CORS, XSS, CSRF, CSP, and browser defenses.",
};

export function getTrackSummary(slug: string, fallback: string): string {
  return TRACK_SUMMARIES[slug] ?? fallback;
}

export function minutesLabel(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  return `${minutes} min`;
}
