import type { Box, Finding, FindingKind, Impact, Screenshot, ViewportName } from "../analysis.js";

/** De más a menos grave: es el orden de la lista. */
export const IMPACT_ORDER: readonly Impact[] = [
  "critical",
  "serious",
  "moderate",
  "minor",
  "unknown",
];

/** Lo que nota quien usa la web, sin el vocabulario de axe. */
export type Level = "blocks" | "hard" | "annoying" | "unknown";

const LEVELS: Readonly<Record<Impact, Level>> = {
  critical: "blocks",
  serious: "hard",
  moderate: "annoying",
  minor: "annoying",
  unknown: "unknown",
};

export function levelOf(impact: Impact): Level {
  return LEVELS[impact];
}

/** El mismo problema puede repetirse en varias páginas y tamaños de pantalla. */
export interface ProblemGroup {
  readonly key: string;
  /** Posición en la lista completa; no cambia al filtrar. */
  readonly number: number;
  readonly kind: FindingKind;
  readonly ruleId: string;
  readonly impact: Impact;
  readonly findings: readonly [Finding, ...Finding[]];
}

/** Errores del navegador: cambian de texto en cada página y solo los entiende quien desarrolla. */
const BROWSER_ERRORS: ReadonlySet<string> = new Set(["qa-console-error", "qa-resource-error"]);

function groupKey({ kind, ruleId, description }: Finding): string {
  // Las reglas propias describen cada caso: dos enlaces rotos distintos son dos problemas.
  const perCase = ruleId.startsWith("qa-") && !BROWSER_ERRORS.has(ruleId);
  return [kind, ruleId, perCase ? description : ""].join("|");
}

/** Cada incidencia del grupo dice algo distinto: hay que enseñar el texto de cada una. */
export function hasVariedText({ findings }: ProblemGroup): boolean {
  return new Set(findings.map(({ description }) => description)).size > 1;
}

/**
 * Agrupa las incidencias y las ordena por gravedad. Las que debe mirar una persona van al final, y
 * los errores del navegador cierran cada una de las dos listas.
 */
export function groupFindings(findings: readonly Finding[]): ProblemGroup[] {
  const byKey = new Map<string, [Finding, ...Finding[]]>();
  for (const finding of findings) {
    const key = groupKey(finding);
    const known = byKey.get(key);
    if (known) {
      known.push(finding);
    } else {
      byKey.set(key, [finding]);
    }
  }
  const rank = (impact: Impact): number => IMPACT_ORDER.indexOf(impact);
  return [...byKey]
    .map(([key, items]) => ({
      key,
      kind: items[0].kind,
      ruleId: items[0].ruleId,
      impact: items.reduce(
        (worst, item) => (rank(item.impact) < rank(worst) ? item.impact : worst),
        items[0].impact,
      ),
      findings: items,
    }))
    .sort(
      (a, b) =>
        Number(a.kind === "needs_review") - Number(b.kind === "needs_review") ||
        Number(BROWSER_ERRORS.has(a.ruleId)) - Number(BROWSER_ERRORS.has(b.ruleId)) ||
        rank(a.impact) - rank(b.impact),
    )
    .map((group, index) => ({ ...group, number: index + 1 }));
}

export interface FindingFilters {
  readonly kind: FindingKind | "";
  readonly impact: Impact | "";
  readonly ruleId: string;
  readonly viewport?: ViewportName | "";
}

export const NO_FILTERS: FindingFilters = { kind: "", impact: "", ruleId: "" };

type Filterable = Pick<Finding, "kind" | "impact" | "ruleId" | "viewport">;

/** Filtros combinables; sirven igual para incidencias sueltas que para problemas agrupados. */
export function filterFindings<T extends Filterable>(
  findings: readonly T[],
  filters: FindingFilters,
): T[] {
  return findings.filter(
    (finding) =>
      (filters.kind === "" || finding.kind === filters.kind) &&
      (filters.impact === "" || finding.impact === filters.impact) &&
      (filters.ruleId === "" || finding.ruleId === filters.ruleId) &&
      (!filters.viewport || finding.viewport === filters.viewport),
  );
}

export interface Headline {
  readonly level: Level | "none";
  /** Cuántos problemas cuenta el titular. */
  readonly main: number;
  /** Problemas automáticos que el titular no cuenta. */
  readonly rest: number;
  readonly review: number;
}

export function headlineOf(groups: readonly ProblemGroup[]): Headline {
  const automatic = groups.filter((group) => group.kind === "automatic");
  const review = groups.length - automatic.length;
  for (const level of ["blocks", "hard"] as const) {
    const main = automatic.filter((group) => levelOf(group.impact) === level).length;
    if (main > 0) {
      return { level, main, rest: automatic.length - main, review };
    }
  }
  return {
    level: automatic.length > 0 ? "annoying" : "none",
    main: automatic.length,
    rest: 0,
    review,
  };
}

export function captureOf(
  finding: Finding,
  captures: readonly Screenshot[],
): Screenshot | undefined {
  const sameSize = captures.filter(
    (capture) => capture.viewport === (finding.viewport ?? "desktop"),
  );
  if (finding.pageUrl === undefined) {
    return sameSize.length === 1 ? sameSize[0] : undefined;
  }
  return sameSize.find((capture) => capture.pageUrl === finding.pageUrl);
}

/** Sitios del problema que se ven en una captura; la imagen se corta en páginas muy largas. */
export function boxesIn(
  group: ProblemGroup,
  capture: Screenshot,
  captures: readonly Screenshot[],
): Box[] {
  return group.findings
    .filter((finding) => captureOf(finding, captures)?.index === capture.index)
    .flatMap((finding) => finding.nodes)
    .flatMap(({ box }) =>
      box &&
      box.width > 0 &&
      box.height > 0 &&
      box.x < capture.width &&
      box.y < capture.height &&
      box.x + box.width > 0 &&
      box.y + box.height > 0
        ? [box]
        : [],
    );
}

/** Primer sitio visible, buscando antes en la captura que ya se está mirando. */
export function firstPlace(
  group: ProblemGroup,
  captures: readonly Screenshot[],
  preferred?: Screenshot,
): { capture: Screenshot; box: Box } | null {
  for (const capture of preferred ? [preferred, ...captures] : captures) {
    const [box] = boxesIn(group, capture, captures);
    if (box) {
      return { capture, box };
    }
  }
  return null;
}

/** El problema es de la página entera, no de un sitio que se pueda señalar. */
export function isWholePage(group: ProblemGroup): boolean {
  return group.findings.some(({ nodes }) =>
    nodes.some(({ selector }) => selector === "html" || selector === "body"),
  );
}
