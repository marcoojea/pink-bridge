import {
  API_VERSION,
  DEFAULT_LANGUAGE,
  findingText,
  type Analysis,
  type AnalysisSummary,
  type Finding,
  type Language,
  type ReviewState,
} from "@pink-bridge/shared";
import { REPORT_TEXTS } from "./texts.js";

export interface ReportEvidence {
  readonly type: string;
  readonly content: string;
  readonly redacted: boolean;
}

export interface ReportFinding {
  readonly id: string;
  readonly kind: Finding["kind"];
  readonly ruleId: string;
  readonly impact: Finding["impact"];
  /** Página y tamaño donde aparece. `null` en revisiones guardadas antes de registrarlo. */
  readonly pageUrl: string | null;
  readonly viewport: Finding["viewport"] | null;
  readonly description: string;
  readonly recommendation: string;
  readonly wcagReferences: readonly string[];
  readonly helpUrl: string | null;
  readonly affectedNodeCount: number;
  readonly review: {
    readonly status: ReviewState["status"];
    readonly note: string | null;
    readonly updatedAt: string;
  } | null;
  readonly nodes: readonly {
    readonly selector: string;
    readonly evidence: readonly ReportEvidence[];
  }[];
}

export interface ReportModel {
  readonly schemaVersion: 1;
  readonly language: Language;
  readonly generatedAt: string;
  readonly tool: { readonly name: "Pink Bridge"; readonly version: string };
  readonly analysis: {
    readonly id: string;
    readonly url: string;
    readonly normalizedUrl: string;
    readonly source: Analysis["source"];
    readonly createdAt: string;
    readonly finishedAt: string | null;
    readonly durationMs: number | null;
    readonly axeVersion: string | null;
    readonly ruleSet: string;
  };
  readonly summary: AnalysisSummary | null;
  readonly findings: readonly ReportFinding[];
  readonly limitations: readonly string[];
}

/** Construye el modelo normalizado a partir de una auditoría completada y sus revisiones. */
export function buildReport(
  analysis: Analysis,
  findings: readonly Finding[],
  reviews: readonly ReviewState[],
  generatedAt: string,
  language: Language = DEFAULT_LANGUAGE,
): ReportModel {
  const texts = REPORT_TEXTS[language];
  const reviewsById = new Map(reviews.map((review) => [review.findingId, review]));

  return {
    schemaVersion: 1,
    language,
    generatedAt,
    tool: { name: "Pink Bridge", version: API_VERSION },
    analysis: {
      id: analysis.id,
      url: analysis.url,
      normalizedUrl: analysis.normalizedUrl,
      source: analysis.source,
      createdAt: analysis.createdAt,
      finishedAt: analysis.finishedAt,
      durationMs: analysis.durationMs,
      axeVersion: analysis.axeVersion,
      ruleSet: texts.ruleSet(analysis.axeVersion),
    },
    summary: analysis.summary,
    findings: findings.map((finding) => {
      const review = reviewsById.get(finding.id);
      const text = findingText(finding, language);
      return {
        id: finding.id,
        kind: finding.kind,
        ruleId: finding.ruleId,
        impact: finding.impact,
        pageUrl: finding.pageUrl ?? null,
        viewport: finding.viewport ?? null,
        description: text.description,
        recommendation: text.recommendation,
        wcagReferences: finding.wcagReferences,
        helpUrl: finding.helpUrl,
        affectedNodeCount: finding.affectedNodeCount,
        review: review
          ? { status: review.status, note: review.note, updatedAt: review.updatedAt }
          : null,
        nodes: finding.nodes.map((node) => ({
          selector: node.selector,
          evidence: node.evidence.map((item) => ({
            type: item.type,
            content: item.content,
            redacted: item.redacted,
          })),
        })),
      };
    }),
    limitations: texts.limitations,
  };
}

export function renderReportJson(model: ReportModel): string {
  return `${JSON.stringify(model, null, 2)}\n`;
}

/** Sin scripts ni red. Las imágenes solo pueden ir dentro del propio fichero. */
export const REPORT_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";

/** Escapa los caracteres significativos de HTML. Todo texto del informe pasa por aquí. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function findingSection(finding: ReportFinding, language: Language): string {
  const texts = REPORT_TEXTS[language];
  const review = finding.review
    ? `<p>${texts.reviewStatus}: <strong>${texts.reviewStatuses[finding.review.status]}</strong>${
        finding.review.note ? `. ${texts.note}: ${escapeHtml(finding.review.note)}` : ""
      }</p>`
    : `<p>${texts.reviewStatus}: ${texts.reviewStatuses.pending}</p>`;
  const nodes = finding.nodes
    .map(
      (node) =>
        `<li><p>Selector: <code>${escapeHtml(node.selector)}</code></p>${node.evidence
          .map(
            (item) =>
              `<pre${item.type === "failure_summary" ? ' lang="en"' : ""}><code>${escapeHtml(item.content)}</code></pre>${item.redacted ? `<p>${texts.redacted}</p>` : ""}`,
          )
          .join("")}</li>`,
    )
    .join("");
  const wcag =
    finding.wcagReferences.length > 0
      ? `WCAG ${finding.wcagReferences.map(escapeHtml).join(", ")}`
      : texts.noWcag;
  const kind = texts.kinds[finding.kind];

  const viewport = finding.viewport ? ` (${texts.viewports[finding.viewport]})` : "";
  const where =
    finding.pageUrl === null
      ? ""
      : `\n  <p>${texts.where}: ${escapeHtml(finding.pageUrl)}${viewport}</p>`;

  return `<article>
  <h3>${escapeHtml(finding.ruleId)}</h3>
  <p><span class="badge">${texts.impacts[finding.impact]}</span> <span class="badge">${kind}</span></p>
  <p>${escapeHtml(finding.description)}</p>${where}
  <p>${escapeHtml(wcag)}</p>
  <p><strong>${texts.recommendation}:</strong> ${escapeHtml(finding.recommendation)}</p>
  ${review}
  <p>${texts.affected}: ${String(finding.affectedNodeCount)}</p>
  <ol>${nodes}</ol>
</article>`;
}

/**
 * Informe HTML en un solo fichero, sin scripts ni recursos externos.
 * `captures` es la sección ya construida por renderCaptures; vacía si no se incluyen capturas.
 */
export function renderReportHtml(model: ReportModel, captures = ""): string {
  const automatic = model.findings.filter((finding) => finding.kind === "automatic");
  const review = model.findings.filter((finding) => finding.kind === "needs_review");
  const summary = model.summary;
  const texts = REPORT_TEXTS[model.language];
  const section = (finding: ReportFinding): string => findingSection(finding, model.language);

  return `<!doctype html>
<html lang="${model.language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${REPORT_CSP}">
  <title>${texts.title}: ${escapeHtml(model.analysis.normalizedUrl)}</title>
  <style>
    body { font-family: system-ui, sans-serif; line-height: 1.55; margin: 0 auto; max-width: 52rem; padding: 1.25rem; color: #111113; background: #fff; overflow-wrap: anywhere; }
    h1 { font-size: 1.6rem; } h2 { font-size: 1.25rem; margin-top: 2rem; } h3 { font-size: 1.05rem; }
    article { border: 1px solid #dcdce1; border-radius: 0.6rem; padding: 0.9rem 1rem; margin-bottom: 1rem; }
    pre { background: #f3f3f5; padding: 0.5rem; border-radius: 0.4rem; white-space: pre-wrap; word-break: break-word; }
    .badge { display: inline-block; border: 1px solid #8a7a8c; border-radius: 999px; padding: 0 0.5rem; font-size: 0.85rem; }
    figure { margin: 0 0 2rem; } figcaption { font-weight: 600; }
    svg { display: block; width: 100%; height: auto; border: 1px solid #dcdce1; border-radius: 0.75rem; }
    svg.mobile { max-width: 24rem; }
    svg rect { fill: none; stroke: #d1005b; stroke-width: 4; } svg circle { fill: #d1005b; stroke: #fff; stroke-width: 2; }
    svg text { fill: #fff; font: 600 17px system-ui, sans-serif; text-anchor: middle; }
    dt { color: #55555c; } dd { margin: 0 0 0.5rem; font-weight: 600; }
  </style>
</head>
<body>
<main>
  <h1>${texts.title}</h1>
  <p>${texts.generated(`${escapeHtml(model.tool.name)} ${escapeHtml(model.tool.version)}`, escapeHtml(model.generatedAt))}</p>
  <dl>
    <dt>${texts.url}</dt><dd>${escapeHtml(model.analysis.url)}</dd>
    <dt>${texts.date}</dt><dd>${escapeHtml(model.analysis.createdAt)}</dd>
    <dt>${texts.duration}</dt><dd>${model.analysis.durationMs === null ? "—" : String(model.analysis.durationMs)} ms</dd>
    <dt>${texts.engine}</dt><dd>${escapeHtml(model.analysis.ruleSet)}</dd>
  </dl>

  <h2>${texts.summary}</h2>
  ${
    summary === null
      ? `<p>${texts.noSummary}</p>`
      : `<ul>
    <li>${texts.automatic}: ${String(summary.automaticFindings)}</li>
    <li>${texts.affected}: ${String(summary.affectedNodes)}</li>
    <li>${texts.manual}: ${String(summary.needsReview)} (${texts.notApproved})</li>
    <li>${texts.passed}: ${String(summary.passedRules)}</li>
  </ul>`
  }

  ${captures}

  <h2>${texts.automatic}</h2>
  ${automatic.length === 0 ? `<p>${texts.noAutomatic}</p>` : automatic.map(section).join("\n")}

  <h2>${texts.manual}</h2>
  ${review.length === 0 ? `<p>${texts.noManual}</p>` : review.map(section).join("\n")}

  <h2>${texts.limits}</h2>
  <ul>${model.limitations.map((text) => `<li>${escapeHtml(text)}</li>`).join("")}</ul>
</main>
</body>
</html>
`;
}
