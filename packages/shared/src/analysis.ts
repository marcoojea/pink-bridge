import { z } from "zod";

export const IMPACTS = ["critical", "serious", "moderate", "minor", "unknown"] as const;
export const impactSchema = z.enum(IMPACTS);
export type Impact = z.infer<typeof impactSchema>;

export const ANALYSIS_STATUSES = ["queued", "running", "completed", "failed"] as const;
export const analysisStatusSchema = z.enum(ANALYSIS_STATUSES);
export type AnalysisStatus = z.infer<typeof analysisStatusSchema>;

export const ANALYSIS_STAGES = [
  "validating",
  "preparing_browser",
  "navigating",
  "running_checks",
  "processing_results",
  "saving_report",
  "completed",
] as const;
export const analysisStageSchema = z.enum(ANALYSIS_STAGES);
export type AnalysisStage = z.infer<typeof analysisStageSchema>;

export const ANALYSIS_ERROR_CODES = [
  "invalid_url",
  "url_too_long",
  "unsupported_protocol",
  "credentials_in_url",
  "sensitive_query_parameter",
  "blocked_destination",
  "dns_error",
  "navigation_timeout",
  "navigation_failed",
  "certificate_error",
  "http_error",
  "non_html_content",
  "response_too_large",
  "browser_error",
  "checks_error",
  "analysis_timeout",
  "interrupted",
  "persistence_error",
] as const;
export const analysisErrorCodeSchema = z.enum(ANALYSIS_ERROR_CODES);
export type AnalysisErrorCode = z.infer<typeof analysisErrorCodeSchema>;

export const findingKindSchema = z.enum(["automatic", "needs_review"]);
export type FindingKind = z.infer<typeof findingKindSchema>;

export const impactCountsSchema = z
  .object({
    critical: z.number().int().nonnegative(),
    serious: z.number().int().nonnegative(),
    moderate: z.number().int().nonnegative(),
    minor: z.number().int().nonnegative(),
    unknown: z.number().int().nonnegative(),
  })
  .strict();
export type ImpactCounts = z.infer<typeof impactCountsSchema>;

export const analysisSummarySchema = z
  .object({
    automaticRules: z.number().int().nonnegative(),
    automaticFindings: z.number().int().nonnegative(),
    affectedNodes: z.number().int().nonnegative(),
    needsReview: z.number().int().nonnegative(),
    passedRules: z.number().int().nonnegative(),
    byImpact: impactCountsSchema,
    pagesAnalyzed: z.number().int().nonnegative().optional(),
  })
  .strict();
export type AnalysisSummary = z.infer<typeof analysisSummarySchema>;

export const analysisSchema = z
  .object({
    id: z.uuid(),
    url: z.string().min(1),
    normalizedUrl: z.string().min(1),
    source: z.enum(["url", "demo"]),
    mode: z.enum(["page", "site"]).optional(),
    maxPages: z.number().int().nullable().optional(),
    createdAt: z.iso.datetime(),
    startedAt: z.iso.datetime().nullable(),
    finishedAt: z.iso.datetime().nullable(),
    durationMs: z.number().int().nonnegative().nullable(),
    status: analysisStatusSchema,
    stage: analysisStageSchema.nullable(),
    axeVersion: z.string().nullable(),
    summary: analysisSummarySchema.nullable(),
    errorCode: analysisErrorCodeSchema.nullable(),
    errorMessage: z.string().nullable(),
  })
  .strict();
export type Analysis = z.infer<typeof analysisSchema>;

export const fingerprintSchema = z
  .object({
    strong: z.string().regex(/^[a-f0-9]{64}$/),
    loose: z.string().regex(/^[a-f0-9]{64}$/),
  })
  .strict();
export type Fingerprint = z.infer<typeof fingerprintSchema>;

export const evidenceSchema = z
  .object({
    type: z.enum(["html_snippet", "failure_summary"]),
    content: z.string(),
    redacted: z.boolean(),
  })
  .strict();
export type Evidence = z.infer<typeof evidenceSchema>;

/** Rectángulo en px CSS desde la esquina superior izquierda del documento. */
export const boxSchema = z
  .object({
    x: z.number().int().nonnegative(),
    y: z.number().int().nonnegative(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  })
  .strict();
export type Box = z.infer<typeof boxSchema>;

export const affectedNodeSchema = z
  .object({
    id: z.string().min(1),
    findingId: z.string().min(1),
    target: z.array(z.string()),
    selector: z.string(),
    evidence: z.array(evidenceSchema),
    /** Dónde está en la captura. Falta si no hay captura o si el elemento no se ve en ella. */
    box: boxSchema.optional(),
  })
  .strict();
export type AffectedNode = z.infer<typeof affectedNodeSchema>;

export const VIEWPORT_NAMES = ["mobile", "tablet", "desktop"] as const;
export const viewportNameSchema = z.enum(VIEWPORT_NAMES);
export type ViewportName = z.infer<typeof viewportNameSchema>;

/** Captura de una página en un tamaño de ventana. La imagen se pide aparte, por su índice. */
/** Problemas de una parada del recorrido con teclado: atasco, foco invisible u orden dudoso. */
export const KEYBOARD_PROBLEMS = ["trap", "focus", "order"] as const;

/** Camino del tabulador por la página, en las coordenadas de la captura. */
export const keyboardPathSchema = z
  .object({
    /** Falso si no llegó al final: por un atasco, una ventana abierta o falta de tiempo. */
    complete: z.boolean(),
    /** En orden. La posición es null si esa parada no se ve en la captura. */
    stops: z.array(
      z
        .object({ box: boxSchema.nullable(), problem: z.enum(KEYBOARD_PROBLEMS).optional() })
        .strict(),
    ),
    /** Lo que se puede pulsar con el ratón y el tabulador no alcanza. */
    unreachable: z.array(boxSchema),
  })
  .strict();
export type KeyboardPath = z.infer<typeof keyboardPathSchema>;

export const screenshotSchema = z
  .object({
    index: z.number().int().nonnegative(),
    pageUrl: z.string().min(1),
    viewport: viewportNameSchema,
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    /** Solo en escritorio. Ausente en auditorías anteriores al recorrido con teclado. */
    keyboard: keyboardPathSchema.optional(),
  })
  .strict();
export type Screenshot = z.infer<typeof screenshotSchema>;

export const findingSchema = z
  .object({
    id: z.string().min(1),
    analysisId: z.uuid(),
    kind: findingKindSchema,
    /** Página y tamaño donde aparece. Ausentes en análisis anteriores al modo sitio. */
    pageUrl: z.string().optional(),
    viewport: viewportNameSchema.optional(),
    ruleId: z.string().min(1),
    description: z.string(),
    help: z.string(),
    helpUrl: z.string().nullable(),
    impact: impactSchema,
    wcagReferences: z.array(z.string()),
    affectedNodeCount: z.number().int().nonnegative(),
    recommendation: z.string(),
    detectedAt: z.iso.datetime(),
    fingerprint: fingerprintSchema,
    nodes: z.array(affectedNodeSchema),
  })
  .strict();
export type Finding = z.infer<typeof findingSchema>;
