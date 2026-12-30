import type { AnalysisStage } from "@pink-bridge/shared";

/** Orden de las etapas reales del proceso, para mostrar el progreso. */
export const STAGE_ORDER: readonly AnalysisStage[] = [
  "validating",
  "preparing_browser",
  "navigating",
  "running_checks",
  "processing_results",
  "saving_report",
  "completed",
];

export function formatDate(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(iso),
  );
}

export function formatDuration(ms: number | null, locale: string): string {
  if (ms === null) {
    return "—";
  }
  return `${(ms / 1000).toLocaleString(locale, { maximumFractionDigits: 1 })} s`;
}
