import type { ComparisonEntry, Impact, Language } from "@pink-bridge/shared";
import type { AuditRun } from "./audit.js";
import type { CiComparison } from "./gate.js";

const TEXTS = {
  es: {
    impacts: {
      critical: "crítico",
      serious: "grave",
      moderate: "moderado",
      minor: "menor",
      unknown: "sin clasificar",
    },
    title: { page: "auditoría de página", site: "auditoría de sitio" },
    address: "Dirección",
    pages: "Páginas revisadas",
    automatic: "Incidencias automáticas",
    affected: "Elementos afectados",
    review: "Para revisar a mano",
    bySeverity: "Por gravedad:",
    comparison: "Comparación con la línea base:",
    added: "Nuevas",
    resolved: "Resueltas (sin comprobar)",
    persistent: "Persistentes",
    elements: "elem.",
    blocks: "(bloquea el CI)",
    noBaseline: "Resultado: auditoría completada (sin línea base, nada que comparar).",
    fail: (count: number, severity: string) =>
      `Resultado: FALLO. ${String(count)} nueva(s) incidencia(s) con gravedad ${severity} o superior.`,
    warn: (count: number, severity: string) =>
      `Resultado: ${String(count)} nueva(s) incidencia(s) con gravedad ${severity} o superior. Sin --fail-on-new, no falla.`,
    pass: (severity: string) =>
      `Resultado: sin nuevas incidencias con gravedad ${severity} o superior.`,
  },
  en: {
    impacts: {
      critical: "critical",
      serious: "serious",
      moderate: "moderate",
      minor: "minor",
      unknown: "unclassified",
    },
    title: { page: "page audit", site: "site audit" },
    address: "Address",
    pages: "Pages audited",
    automatic: "Automatic issues",
    affected: "Affected elements",
    review: "For manual review",
    bySeverity: "By severity:",
    comparison: "Compared with the baseline:",
    added: "New",
    resolved: "Resolved (not verified)",
    persistent: "Still present",
    elements: "elem.",
    blocks: "(blocks CI)",
    noBaseline: "Result: audit completed (no baseline, nothing to compare).",
    fail: (count: number, severity: string) =>
      `Result: FAILED. ${String(count)} new issue(s) with severity ${severity} or higher.`,
    warn: (count: number, severity: string) =>
      `Result: ${String(count)} new issue(s) with severity ${severity} or higher. Without --fail-on-new it does not fail.`,
    pass: (severity: string) => `Result: no new issues with severity ${severity} or higher.`,
  },
} as const;

function countLine(label: string, value: number, indent = 1): string {
  return `${"  ".repeat(indent)}${label}: ${String(value)}`;
}

function entryLine(entry: ComparisonEntry, blocking: boolean, language: Language): string {
  const texts = TEXTS[language];
  const tag = blocking ? ` ${texts.blocks}` : "";
  return `  - [${texts.impacts[entry.impact]}] ${entry.ruleId} · ${String(entry.affectedNodeCount)} ${texts.elements}${tag}`;
}

export interface FormatOptions {
  readonly failOnNew: boolean;
  readonly minImpact: Impact;
  readonly language: Language;
}

/** Resumen legible para el log de CI. Una línea por dato; sin HTML ni fragmentos de la página. */
export function formatAuditLines(
  run: AuditRun,
  comparison: CiComparison | undefined,
  options: FormatOptions,
): string[] {
  const { summary } = run;
  const texts = TEXTS[options.language];
  const lines: string[] = [
    `Pink Bridge · ${texts.title[run.mode]}`,
    `${texts.address}: ${run.analysis.normalizedUrl}`,
  ];
  if (run.mode === "site") {
    lines.push(countLine(texts.pages, summary.pagesAnalyzed ?? 0));
  }
  lines.push(
    countLine(texts.automatic, summary.automaticFindings),
    countLine(texts.affected, summary.affectedNodes),
    countLine(texts.review, summary.needsReview),
    texts.bySeverity,
    countLine(texts.impacts.critical, summary.byImpact.critical),
    countLine(texts.impacts.serious, summary.byImpact.serious),
    countLine(texts.impacts.moderate, summary.byImpact.moderate),
    countLine(texts.impacts.minor, summary.byImpact.minor),
  );

  if (comparison !== undefined) {
    const blockingIds = new Set(comparison.blocking.map((entry) => entry.targetFindingId));
    lines.push(
      texts.comparison,
      countLine(texts.added, comparison.newFindings.length),
      countLine(texts.resolved, comparison.resolvedFindings.length),
      countLine(texts.persistent, comparison.persistentFindings.length),
    );
    for (const entry of comparison.newFindings) {
      lines.push(entryLine(entry, blockingIds.has(entry.targetFindingId), options.language));
    }
  }

  const threshold = texts.impacts[options.minImpact];
  const blocking = comparison?.blocking.length ?? 0;
  if (comparison === undefined) {
    lines.push(texts.noBaseline);
  } else if (blocking > 0 && options.failOnNew) {
    lines.push(texts.fail(blocking, threshold));
  } else if (blocking > 0) {
    lines.push(texts.warn(blocking, threshold));
  } else {
    lines.push(texts.pass(threshold));
  }
  return lines;
}
