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

const dateFormatter = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

export function formatDuration(ms: number | null): string {
  if (ms === null) {
    return "—";
  }
  return `${(ms / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })} s`;
}
