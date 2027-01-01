import {
  API_VERSION,
  countCriteria,
  CRITERION_STATUSES,
  criterionResults,
  screenReaderResults,
  DEFAULT_LANGUAGE,
  findingText,
  groupFindings,
  hasVariedText,
  headlineOf,
  isWholePage,
  levelOf,
  plainText,
  PROBLEM_TEXTS,
  problemTitle,
  whereText,
  type Analysis,
  type AnalysisSummary,
  type CriterionResult,
  type CriterionReview,
  type CriterionStatus,
  type Finding,
  type Language,
  type ProblemGroup,
  type ReviewState,
  type ViewportName,
} from "@pink-bridge/shared";
import {
  renderCaptures,
  renderCrop,
  renderImages,
  renderKeyboard,
  type ReportCapture,
} from "./captures.js";
import { escapeHtml } from "./escape.js";
import { REPORT_STYLES } from "./report-styles.js";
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

/** Un criterio de WCAG 2.2 A o AA, con lo que se ha decidido y quién. */
export interface ReportCriterion {
  readonly id: string;
  readonly level: "A" | "AA";
  readonly name: string;
  readonly status: CriterionStatus;
  /** `null`: no lo ha decidido nadie, sigue sin comprobar. */
  readonly source: CriterionResult["source"];
  readonly note: string | null;
  readonly updatedAt: string | null;
  /** Incidencias que la revisión automática da por seguras en este criterio. */
  readonly failureIds: readonly string[];
  /** Incidencias que tiene que mirar una persona. */
  readonly doubtIds: readonly string[];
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
  readonly screenReader: readonly {
    readonly id: string;
    readonly name: string;
    readonly status: CriterionStatus;
    readonly note: string | null;
  }[];
  readonly criteria: {
    readonly counts: Readonly<Record<CriterionStatus, number>>;
    readonly items: readonly ReportCriterion[];
  };
  readonly limitations: readonly string[];
}

/** Construye el modelo normalizado a partir de una auditoría completada y sus revisiones. */
export function buildReport(
  analysis: Analysis,
  findings: readonly Finding[],
  reviews: readonly ReviewState[],
  generatedAt: string,
  language: Language = DEFAULT_LANGUAGE,
  criterionReviews: readonly CriterionReview[] = [],
): ReportModel {
  const criteria = criterionResults(findings, criterionReviews);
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
    screenReader: screenReaderResults(criterionReviews).map(({ criterion, status, review }) => ({
      id: criterion.id,
      name: criterion.text[language].name,
      status,
      note: review?.note ?? null,
    })),
    criteria: {
      counts: countCriteria(criteria),
      items: criteria.map(({ criterion, status, source, review, failures, doubts }) => ({
        id: criterion.id,
        level: criterion.level,
        name: criterion.text[language].name,
        status,
        source,
        note: review?.note ?? null,
        updatedAt: review?.updatedAt ?? null,
        failureIds: failures.map(({ id }) => id),
        doubtIds: doubts.map(({ id }) => id),
      })),
    },
    limitations: texts.limitations,
  };
}

export function renderReportJson(model: ReportModel): string {
  return `${JSON.stringify(model, null, 2)}\n`;
}

/** Sin scripts ni red. Las imágenes solo pueden ir dentro del propio fichero. */
export const REPORT_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";

/** Fecha legible en UTC: el fichero es estático y no sabe dónde se va a leer. */
function readableDate(iso: string, language: Language): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  const text = new Intl.DateTimeFormat(language === "en" ? "en-GB" : "es-ES", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date);
  return `${text} UTC`;
}

/** Lista de datos con su nombre. Los valores se escapan aquí. */
function facts(items: readonly (readonly [name: string, value: string])[]): string {
  return `<dl class="facts">${items
    .map(([name, value]) => `<div><dt>${name}:</dt><dd>${escapeHtml(value)}</dd></div>`)
    .join("")}</dl>`;
}

function occurrence(finding: ReportFinding, language: Language, withText: boolean): string {
  const texts = REPORT_TEXTS[language];
  const viewport = finding.viewport ? ` (${texts.viewports[finding.viewport]})` : "";
  const where = finding.pageUrl === null ? "" : `<p>${escapeHtml(finding.pageUrl)}${viewport}</p>`;
  const nodes = finding.nodes
    .map(
      (node) =>
        `<li><code>${escapeHtml(node.selector)}</code>${node.evidence
          .map(
            (item) =>
              `<pre${item.type === "failure_summary" ? ' lang="en"' : ""}><code>${escapeHtml(item.content)}</code></pre>${item.redacted ? `<p>${texts.redacted}</p>` : ""}`,
          )
          .join("")}</li>`,
    )
    .join("");
  const text = withText ? `<p>${escapeHtml(finding.description)}</p>` : "";
  return `${where}${text}<p>${texts.affected}: ${String(finding.affectedNodeCount)}</p>${nodes === "" ? "" : `<ul>${nodes}</ul>`}`;
}

/** Lo que ha decidido la persona. Si difiere entre sitios, se enseña cada decisión. */
function reviewNotes(findings: readonly ReportFinding[], language: Language): string {
  const texts = REPORT_TEXTS[language];
  const notes = findings.flatMap(({ review }) =>
    review
      ? [
          `<p class="notice"><strong>${texts.reviewStatus}:</strong> ${texts.reviewStatuses[review.status]}${
            review.note ? `. <strong>${texts.note}:</strong> ${escapeHtml(review.note)}` : ""
          }</p>`,
        ]
      : [],
  );
  return [...new Set(notes)].join("");
}

function problemItem(
  group: ProblemGroup,
  reported: ReadonlyMap<string, ReportFinding>,
  captures: readonly ReportCapture[],
  sizes: readonly ViewportName[],
  language: Language,
): string {
  const texts = REPORT_TEXTS[language];
  const shared = PROBLEM_TEXTS[language];
  const plain = plainText(group.ruleId, language);
  const technical = findingText(group.findings[0], language);
  const varied = hasVariedText(group);
  const findings = group.findings.flatMap(({ id }) => reported.get(id) ?? []);
  const wcag = [...new Set(findings.flatMap(({ wcagReferences }) => wcagReferences))];
  const crop = renderCrop(group, captures, language);
  const level = levelOf(group.impact);
  const notMarked =
    captures.length > 0 && crop === ""
      ? `<p class="muted">${isWholePage(group) ? shared.wholePage : shared.notVisible}</p>`
      : "";
  const example = plain?.example
    ? `<dl class="now-fixed"><div><dt>${shared.now[plain.example.sense]}</dt><dd>${escapeHtml(plain.example.now)}</dd></div><div class="after"><dt>${shared.fixed}</dt><dd>${escapeHtml(plain.example.fixed)}</dd></div></dl>`
    : "";
  const number = String(group.number);

  return `<li class="problem" id="problema-${number}">
  <header><span class="number">${number}</span><div><h3>${escapeHtml(problemTitle(group.ruleId, language))}</h3><p class="level level-${level}">${shared.level[level]}</p></div></header>
  <div class="problem-body${crop === "" ? "" : " with-crop"}">${crop}<div class="problem-text">
    ${notMarked}${group.kind === "needs_review" ? `<p class="notice">${shared.needsReviewHelp}</p>` : ""}
    <p>${escapeHtml(plain?.what ?? technical.description)}</p>
    ${example}
    <p><strong>${shared.howToFix}</strong> ${escapeHtml(plain?.fix ?? technical.recommendation)}</p>
    <p><strong>${shared.where}</strong> ${escapeHtml(whereText(group, sizes, language))}</p>
    ${reviewNotes(findings, language)}
    <details><summary>${shared.technical}</summary><div class="technical">
      ${facts([
        [texts.rule, group.ruleId],
        [texts.kind, texts.kinds[group.kind]],
        [texts.impact, texts.impacts[group.impact]],
        ["WCAG", wcag.length > 0 ? wcag.join(", ") : texts.noWcag],
      ])}
      ${varied ? "" : `<p>${escapeHtml(technical.description)}</p>`}
      <p><strong>${texts.recommendation}:</strong> ${escapeHtml(technical.recommendation)}</p>
      ${findings.map((finding) => occurrence(finding, language, varied)).join("\n")}
    </div></details>
  </div></div>
</li>`;
}

/**
 * Informe HTML en un solo fichero, sin scripts ni recursos externos.
 * `findings` son las mismas incidencias del modelo, con el sitio que ocupan en las capturas.
 */
/** Los criterios, uno a uno. Si nadie ha revisado ninguno, solo se dice eso: la lista no aportaría nada. */
function renderCriteria(
  { criteria, language }: ReportModel,
  groups: readonly ProblemGroup[],
): string {
  const texts = REPORT_TEXTS[language].criteria;
  const links = (ids: readonly string[]): string =>
    groups
      .filter((group) => group.findings.some(({ id }) => ids.includes(id)))
      .map(
        (group) =>
          `<a href="#problema-${String(group.number)}">${String(group.number)}. ${escapeHtml(problemTitle(group.ruleId, language))}</a>`,
      )
      .join(", ");
  const item = (criterion: ReportCriterion): string => {
    const discarded = criterion.source === "person" && criterion.status !== "fail";
    return `<li>
      <p><strong>${criterion.id} ${escapeHtml(criterion.name)}</strong> <span class="muted">(${criterion.level})</span></p>
      <p class="criterion-${criterion.status}">${texts.statuses[criterion.status]}${criterion.source === null ? "" : ` · ${texts.sources[criterion.source]}`}</p>
      ${criterion.note === null ? "" : `<p class="criterion-note">${escapeHtml(criterion.note)}</p>`}
      ${criterion.failureIds.length === 0 ? "" : `<p>${discarded ? texts.discarded : texts.failures} ${links(criterion.failureIds)}</p>`}
      ${criterion.doubtIds.length === 0 ? "" : `<p>${texts.doubts} ${links(criterion.doubtIds)}</p>`}
    </li>`;
  };
  const reviewed = criteria.items.some(({ source }) => source === "person");
  return `<section>
  <h2>${texts.title}</h2>
  <p>${reviewed ? texts.lead : texts.nobody}</p>
  ${
    reviewed
      ? `${facts(CRITERION_STATUSES.map((status) => [texts.statuses[status], String(criteria.counts[status])]))}
  <ul class="criteria">${criteria.items.map(item).join("\n")}</ul>`
      : ""
  }
</section>`;
}

function renderScreenReader({ screenReader, language }: ReportModel): string {
  const texts = REPORT_TEXTS[language].criteria;
  const heard = screenReader.some(({ status }) => status !== "not_checked");
  const items = screenReader.map(
    ({ name, status, note }) => `<li>
      <p><strong>${escapeHtml(name)}</strong></p>
      <p class="criterion-${status}">${texts.statuses[status]}</p>
      ${note === null ? "" : `<p class="criterion-note">${escapeHtml(note)}</p>`}
    </li>`,
  );
  return `<section>
  <h2>${texts.screenReader}</h2>
  ${heard ? `<ul class="criteria">${items.join("\n")}</ul>` : `<p>${texts.unheard}</p>`}
</section>`;
}

export function renderReportHtml(
  model: ReportModel,
  findings: readonly Finding[],
  captures: readonly ReportCapture[] = [],
): string {
  const { language, analysis, summary } = model;
  const texts = REPORT_TEXTS[language];
  const shared = PROBLEM_TEXTS[language];
  const groups = groupFindings(findings);
  const headline = headlineOf(groups);
  const reported = new Map(model.findings.map((finding) => [finding.id, finding]));
  const seen = new Set<ViewportName>(
    captures.length > 0
      ? captures.map(({ viewport }) => viewport)
      : findings.map(({ viewport }) => viewport ?? "desktop"),
  );
  const sizes = [...seen];
  const list = (kind: Finding["kind"]): string =>
    groups
      .filter((group) => group.kind === kind)
      .map((group) => problemItem(group, reported, captures, sizes, language))
      .join("\n");
  const automatic = list("automatic");
  const review = list("needs_review");
  // Sin resumen y sin incidencias no se sabe si la página está bien: no se puede decir que sí.
  const title =
    summary === null && groups.length === 0
      ? texts.noSummary
      : headline.level === "none"
        ? shared.headline.none()
        : shared.headline[headline.level](headline.main);

  return `<!doctype html>
<html lang="${language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${REPORT_CSP}">
  <title>${texts.title}: ${escapeHtml(analysis.normalizedUrl)}</title>
  <style>${REPORT_STYLES}</style>
</head>
<body>
${renderImages(captures)}
<main>
  <div class="intro">
    <p class="brand">Pink Bridge · ${texts.title}</p>
    <p class="muted">${escapeHtml(analysis.url)}</p>
    <p class="muted">${escapeHtml(readableDate(analysis.createdAt, language))}</p>
    <h1>${title}</h1>
    ${headline.rest > 0 ? `<p>${shared.rest(headline.rest)}</p>` : ""}
    ${headline.review > 0 ? `<p>${shared.toReview(headline.review)}</p>` : ""}
    ${headline.level === "none" ? `<p>${texts.notEverything}</p>` : ""}
  </div>

  ${renderCaptures(captures, groups, language)}
  ${renderKeyboard(captures, language)}

  ${automatic === "" ? "" : `<section>\n  <h2>${shared.listTitle}</h2>\n  <ol class="problems">${automatic}</ol>\n</section>`}

  ${review === "" ? "" : `<section>\n  <h2>${shared.reviewTitle}</h2>\n  <ol class="problems">${review}</ol>\n</section>`}

  ${renderCriteria(model, groups)}
  ${renderScreenReader(model)}

  <details><summary>${shared.technical}</summary><div class="technical">
    ${facts([
      [texts.engine, analysis.ruleSet],
      [texts.duration, analysis.durationMs === null ? "—" : `${String(analysis.durationMs)} ms`],
      [
        texts.generated,
        `${model.tool.name} ${model.tool.version}, ${readableDate(model.generatedAt, language)}`,
      ],
    ])}
    ${
      summary === null
        ? `<p>${texts.noSummary}</p>`
        : facts([
            [texts.automatic, String(summary.automaticFindings)],
            [texts.affected, String(summary.affectedNodes)],
            [texts.manual, `${String(summary.needsReview)} (${texts.notApproved})`],
            [texts.passed, String(summary.passedRules)],
          ])
    }
  </div></details>

  <section>
    <h2>${texts.limits}</h2>
    <ul class="limits">${texts.plainLimitations.map((text) => `<li>${text}</li>`).join("")}</ul>
  </section>
</main>
</body>
</html>
`;
}
