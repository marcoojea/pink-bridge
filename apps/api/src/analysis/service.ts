import { randomUUID } from "node:crypto";
import { dirname } from "node:path";
import {
  criterionNeedsNote,
  criterionResults,
  type CriterionReview,
  type UpdateCriterionRequest,
} from "@pink-bridge/shared";
import type {
  Analysis,
  AnalysisErrorCode,
  AnalysisStage,
  ApiError,
  CreateAnalysisRequest,
  Finding,
  FindingsQuery,
  ComparisonResult,
  ReviewState,
  Screenshot,
  UpdateReviewRequest,
} from "@pink-bridge/shared";
import { compareAnalyses } from "./compare.js";
import { normalizeAxeResults } from "../analyzer/normalize.js";
import { runSite } from "../analyzer/site.js";
import {
  siteFindings,
  siteScreenshots,
  summarizeFindings,
  type ScreenshotRecord,
} from "../analyzer/audit.js";
import {
  AnalysisRunError,
  DEMO_ORIGIN,
  runAnalysis,
  type RunOptions,
  type RunResult,
  type RunSource,
} from "../analyzer/runAnalysis.js";
import { normalizeTargetUrl } from "../analyzer/urlPolicy.js";
import type { AnalysisRecord, AnalysisStore, FindingFilter } from "./store.js";

/** Duración de cada etapa de una revisión, para saber dónde se gasta el tiempo. */
class StageTimings {
  private readonly marks: { stage: string; at: number }[] = [];
  private readonly clock: () => Date;

  constructor(clock: () => Date) {
    this.clock = clock;
  }

  mark(stage: string): void {
    this.marks.push({ stage, at: this.clock().getTime() });
  }

  total(): number {
    const first = this.marks[0]?.at ?? this.clock().getTime();
    return this.clock().getTime() - first;
  }

  report(): Record<string, number> {
    const durations: Record<string, number> = {};
    this.marks.forEach((mark, index) => {
      const next = this.marks[index + 1]?.at ?? this.clock().getTime();
      durations[mark.stage] = next - mark.at;
    });
    return durations;
  }
}

export class ServiceError extends Error {
  constructor(
    readonly status: 400 | 404 | 409 | 429,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

export interface AnalysisLogger {
  error(context: Record<string, unknown>, message: string): void;
  info?(context: Record<string, unknown>, message: string): void;
}

export interface AnalysisServiceOptions {
  readonly store: AnalysisStore;
  /** Fixture de demostración. Solo se habilita en desarrollo y pruebas. */
  readonly demoFixturePath?: string | undefined;
  /** Carpeta del sitio de demostración multipágina. */
  readonly demoSiteRoot?: string | undefined;
  readonly runner?: (options: RunOptions) => Promise<RunResult>;
  readonly runLimits?: RunOptions["limits"];
  readonly allowedPorts?: readonly number[];
  readonly logger?: AnalysisLogger | undefined;
  readonly maxPending?: number;
  readonly now?: () => Date;
}

export interface CreateOutcome {
  readonly created: boolean;
  readonly analysis: Analysis;
}

/** Convierte un registro interno en la forma pública (sin token de envío). */
export function toPublicAnalysis(record: AnalysisRecord): Analysis {
  return {
    id: record.id,
    url: record.url,
    normalizedUrl: record.normalizedUrl,
    source: record.source,
    mode: record.mode ?? "page",
    maxPages: record.maxPages ?? null,
    createdAt: record.createdAt,
    startedAt: record.startedAt,
    finishedAt: record.finishedAt,
    durationMs: record.durationMs,
    status: record.status,
    stage: record.stage,
    axeVersion: record.axeVersion,
    summary: record.summary,
    errorCode: record.errorCode,
    errorMessage: record.errorMessage,
  };
}

const DEFAULT_MAX_PAGES = 5;
const WAIT_STEP_MS = 200;

const SAFE_MESSAGES: Readonly<Record<AnalysisErrorCode, string>> = {
  invalid_url: "La URL no es válida.",
  url_too_long: "La URL supera la longitud máxima permitida.",
  unsupported_protocol: "Solo se admiten URLs http y https.",
  credentials_in_url: "La URL no puede incluir credenciales.",
  sensitive_query_parameter:
    "La URL contiene parámetros que podrían incluir credenciales o tokens.",
  blocked_destination: "El destino no está permitido.",
  dns_error: "No se pudo resolver el nombre de host.",
  navigation_timeout: "La página tardó demasiado en cargar.",
  navigation_failed: "No se pudo cargar la página.",
  certificate_error: "El certificado HTTPS de la página no es válido.",
  http_error: "La página respondió con un error HTTP.",
  non_html_content: "El recurso no es una página HTML.",
  response_too_large: "Un recurso de la página supera el tamaño máximo.",
  browser_error: "No se pudo preparar el navegador de análisis.",
  checks_error: "Las comprobaciones de accesibilidad no pudieron completarse.",
  analysis_timeout: "El análisis superó el tiempo máximo permitido.",
  interrupted: "El análisis se interrumpió al reiniciar el servidor.",
  persistence_error: "No se pudieron guardar los resultados del análisis.",
};

/**
 * Orquesta los análisis: crea registros, los encola y ejecuta un único trabajo a la vez.
 * Cada transición de estado se persiste antes de continuar.
 */
export class AnalysisService {
  private readonly store: AnalysisStore;
  private readonly demoFixturePath: string | undefined;
  private readonly demoSiteRoot: string | undefined;
  private readonly runner: (options: RunOptions) => Promise<RunResult>;
  private readonly runLimits: RunOptions["limits"];
  private readonly allowedPorts: readonly number[] | undefined;
  private readonly logger: AnalysisLogger | undefined;
  private readonly now: () => Date;
  private readonly maxPending: number;

  private readonly queue: string[] = [];
  private pumping: Promise<void> | null = null;
  private accepting = true;

  constructor(options: AnalysisServiceOptions) {
    this.store = options.store;
    this.demoFixturePath = options.demoFixturePath;
    this.demoSiteRoot = options.demoSiteRoot;
    this.runner = options.runner ?? runAnalysis;
    this.runLimits = options.runLimits;
    this.allowedPorts = options.allowedPorts;
    this.logger = options.logger;
    this.now = options.now ?? (() => new Date());
    this.maxPending = options.maxPending ?? 20;
  }

  /**
   * Crea un análisis. Si el token de envío ya existe, devuelve el análisis existente
   * (evita duplicados por reenvíos accidentales; una repetición intencionada usa otro token).
   */
  /** `admit` se consulta solo si la revisión es válida, nueva y cabe en la cola. */
  async create(
    request: CreateAnalysisRequest,
    admit?: () => ApiError | undefined,
  ): Promise<CreateOutcome> {
    if (this.queue.length >= this.maxPending) {
      throw new ServiceError(
        429,
        "queue_full",
        "Hay demasiados análisis en cola. Inténtalo más tarde.",
      );
    }
    const existing = await this.store.findBySubmissionToken(request.submissionToken);
    if (existing) {
      return { created: false, analysis: toPublicAnalysis(existing) };
    }

    const source = this.resolveSource(request);
    const refusal = admit?.();
    if (refusal !== undefined) {
      throw new ServiceError(429, refusal.error.code, refusal.error.message);
    }
    const record: AnalysisRecord = {
      id: randomUUID(),
      url: source.url,
      normalizedUrl: source.normalizedUrl,
      source: source.kind,
      mode: source.mode,
      maxPages: source.maxPages,
      screenshots: request.screenshots ?? true,
      submissionToken: request.submissionToken,
      createdAt: this.now().toISOString(),
      startedAt: null,
      finishedAt: null,
      durationMs: null,
      status: "queued",
      stage: null,
      axeVersion: null,
      summary: null,
      errorCode: null,
      errorMessage: null,
    };

    await this.store.insertAnalysis(record);
    this.enqueue(record.id);
    return { created: true, analysis: toPublicAnalysis(record) };
  }

  async get(id: string): Promise<Analysis | undefined> {
    const record = await this.store.getAnalysis(id);
    return record ? toPublicAnalysis(record) : undefined;
  }

  async list(limit: number, offset: number): Promise<{ items: Analysis[]; total: number }> {
    const page = await this.store.listAnalyses(limit, offset);
    return { items: page.items.map(toPublicAnalysis), total: page.total };
  }

  /** Las revisiones pedidas que aún existan, de la más reciente a la más antigua. */
  async listByIds(ids: readonly string[]): Promise<Analysis[]> {
    const records = await Promise.all([...new Set(ids)].map((id) => this.store.getAnalysis(id)));
    return records
      .flatMap((record) => (record ? [toPublicAnalysis(record)] : []))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /**
   * Espera a que la revisión cambie de etapa o termine, como mucho `maxMs`. Además de avisar antes,
   * mantiene una petición abierta: hay alojamientos que solo dan procesador mientras la hay.
   */
  async waitForChange(
    id: string,
    maxMs: number,
    signal?: AbortSignal,
  ): Promise<Analysis | undefined> {
    const first = await this.get(id);
    const deadline = Date.now() + maxMs;
    let current = first;
    while (
      current !== undefined &&
      (current.status === "queued" || current.status === "running") &&
      current.status === first?.status &&
      current.stage === first.stage &&
      Date.now() < deadline &&
      signal?.aborted !== true
    ) {
      await new Promise((resolve) => setTimeout(resolve, WAIT_STEP_MS));
      current = await this.get(id);
    }
    return current;
  }

  async findings(analysisId: string, query: FindingsQuery): Promise<Finding[] | undefined> {
    const analysis = await this.store.getAnalysis(analysisId);
    if (!analysis) {
      return undefined;
    }
    const filter: FindingFilter = {
      ...(query.kind !== undefined ? { kind: query.kind } : {}),
      ...(query.impact !== undefined ? { impact: query.impact } : {}),
      ...(query.ruleId !== undefined ? { ruleId: query.ruleId } : {}),
    };
    return this.store.listFindings(analysisId, filter);
  }

  /** Capturas de una revisión, sin las imágenes. Vacío si se hizo sin capturas o se borraron. */
  async screenshots(analysisId: string): Promise<Screenshot[] | undefined> {
    const analysis = await this.store.getAnalysis(analysisId);
    return analysis ? this.store.listScreenshots(analysisId) : undefined;
  }

  async screenshotImage(analysisId: string, index: number): Promise<Buffer | undefined> {
    return this.store.getScreenshotImage(analysisId, index);
  }

  /** Capturas con su imagen, para incluirlas en el informe. */
  async screenshotsWithImages(analysisId: string): Promise<ScreenshotRecord[]> {
    const records: ScreenshotRecord[] = [];
    for (const info of await this.store.listScreenshots(analysisId)) {
      const data = await this.store.getScreenshotImage(analysisId, info.index);
      if (data !== undefined) {
        records.push({ ...info, data });
      }
    }
    return records;
  }

  /** Borra las capturas y conserva las incidencias. Devuelve false si la revisión no existe. */
  async deleteScreenshots(analysisId: string): Promise<boolean> {
    if (!(await this.store.getAnalysis(analysisId))) {
      return false;
    }
    await this.store.deleteScreenshots(analysisId);
    return true;
  }

  /**
   * Guarda la revisión humana de una incidencia. El estado es independiente de la auditoría:
   * marcar "corregida" no equivale a verificar que el problema ha desaparecido.
   */
  async setReview(
    findingId: string,
    request: UpdateReviewRequest,
  ): Promise<ReviewState | undefined> {
    const finding = await this.store.getFinding(findingId);
    if (!finding) {
      return undefined;
    }
    const review: ReviewState = {
      findingId,
      status: request.status,
      note: request.note ?? null,
      updatedAt: this.now().toISOString(),
    };
    await this.store.upsertReview(review);
    return review;
  }

  /** Datos para el informe. Un análisis fallido no tiene informe: nunca se presenta como "sin incidencias". */
  async reportData(analysisId: string): Promise<
    | {
        analysis: Analysis;
        findings: Finding[];
        reviews: ReviewState[];
        criteria: CriterionReview[];
      }
    | undefined
  > {
    const record = await this.store.getAnalysis(analysisId);
    if (!record) {
      return undefined;
    }
    if (record.status !== "completed") {
      throw new ServiceError(
        409,
        "report_unavailable",
        "El informe solo está disponible para análisis completados.",
      );
    }
    const findings = await this.store.listFindings(analysisId, {});
    const reviews = await this.store.listReviews(analysisId);
    const criteria = await this.store.listCriterionReviews(analysisId);
    return { analysis: toPublicAnalysis(record), findings, reviews, criteria };
  }

  /** Compara dos auditorías completadas de la misma URL normalizada. */
  async compare(fromId: string, toId: string): Promise<ComparisonResult | undefined> {
    const from = await this.store.getAnalysis(fromId);
    const to = await this.store.getAnalysis(toId);
    if (!from || !to) {
      return undefined;
    }
    if (from.status !== "completed" || to.status !== "completed") {
      throw new ServiceError(
        409,
        "analysis_not_completed",
        "Solo se pueden comparar análisis completados.",
      );
    }
    if (from.normalizedUrl !== to.normalizedUrl) {
      throw new ServiceError(
        409,
        "incompatible_analyses",
        "Solo se pueden comparar análisis de la misma URL.",
      );
    }
    const baselineFindings = await this.store.listFindings(fromId, {});
    const targetFindings = await this.store.listFindings(toId, {});
    return compareAnalyses(
      toPublicAnalysis(from),
      toPublicAnalysis(to),
      baselineFindings,
      targetFindings,
    );
  }

  async reviews(analysisId: string): Promise<ReviewState[] | undefined> {
    const analysis = await this.store.getAnalysis(analysisId);
    if (!analysis) {
      return undefined;
    }
    return this.store.listReviews(analysisId);
  }

  /** Guarda lo que una persona ha comprobado de un criterio de WCAG. */
  async setCriterionReview(
    analysisId: string,
    criterion: string,
    request: UpdateCriterionRequest,
  ): Promise<CriterionReview | undefined> {
    const analysis = await this.store.getAnalysis(analysisId);
    if (!analysis) {
      return undefined;
    }
    if (analysis.status !== "completed") {
      throw new ServiceError(
        409,
        "analysis_not_completed",
        "Solo se pueden revisar los criterios de un análisis completado.",
      );
    }
    const note = request.note === undefined || request.note === "" ? null : request.note;
    const review: CriterionReview = {
      criterion,
      status: request.status,
      note,
      updatedAt: this.now().toISOString(),
    };
    const findings = await this.store.listFindings(analysisId, {});
    const result = criterionResults(findings, []).find((item) => item.criterion.id === criterion);
    if (note === null && criterionNeedsNote(request.status, result?.failures.length ?? 0)) {
      throw new ServiceError(
        400,
        "validation_error",
        "Explica en la nota qué has visto: sin esa explicación, el resultado no se puede justificar.",
      );
    }
    await this.store.upsertCriterionReview(analysisId, review);
    return review;
  }

  async criterionReviews(analysisId: string): Promise<CriterionReview[] | undefined> {
    const analysis = await this.store.getAnalysis(analysisId);
    return analysis ? this.store.listCriterionReviews(analysisId) : undefined;
  }

  /** Marca como fallidos los análisis que quedaron en cola o en curso tras un reinicio. */
  async recoverInterrupted(): Promise<number> {
    const pending = await this.store.listByStatus(["queued", "running"]);
    const finishedAt = this.now().toISOString();
    let failed = 0;
    for (const record of pending) {
      if (record.status === "queued") {
        // Nunca llegó a empezar: se retoma desde la cola persistida, sin perder la petición.
        this.enqueue(record.id);
        continue;
      }
      await this.store.updateAnalysis(record.id, {
        status: "failed",
        stage: null,
        finishedAt,
        errorCode: "interrupted",
        errorMessage: SAFE_MESSAGES.interrupted,
      });
      failed += 1;
    }
    return failed;
  }

  /** Espera a que la cola quede vacía. Útil en pruebas y para un cierre ordenado. */
  async drain(): Promise<void> {
    while (this.pumping !== null) {
      await this.pumping;
    }
  }

  /** Deja de aceptar trabajos nuevos y espera al que esté en curso. */
  async stop(): Promise<void> {
    this.accepting = false;
    this.queue.length = 0;
    await this.drain();
  }

  private resolveSource(request: CreateAnalysisRequest): {
    kind: "url" | "demo";
    mode: "page" | "site";
    maxPages: number | null;
    url: string;
    normalizedUrl: string;
    runSource: RunSource;
  } {
    if (request.target === "demo-site") {
      if (this.demoSiteRoot === undefined) {
        throw new ServiceError(
          404,
          "not_found",
          "La demostración no está disponible en este entorno.",
        );
      }
      return {
        kind: "demo",
        mode: "site",
        maxPages: request.maxPages ?? DEFAULT_MAX_PAGES,
        url: `${DEMO_ORIGIN}/`,
        normalizedUrl: `${DEMO_ORIGIN}/`,
        runSource: { kind: "demo", fixturePath: this.demoSiteRoot, siteRoot: this.demoSiteRoot },
      };
    }
    if (request.target === "demo") {
      if (this.demoFixturePath === undefined) {
        throw new ServiceError(
          404,
          "not_found",
          "La demostración no está disponible en este entorno.",
        );
      }
      return {
        kind: "demo",
        mode: "page",
        maxPages: null,
        url: `${DEMO_ORIGIN}/`,
        normalizedUrl: `${DEMO_ORIGIN}/`,
        runSource: { kind: "demo", fixturePath: this.demoFixturePath },
      };
    }

    const target = normalizeTargetUrl(request.url ?? "", this.allowedPorts);
    return {
      kind: "url",
      mode: request.maxPages !== undefined ? "site" : "page",
      maxPages: request.maxPages ?? null,
      url: target.normalized,
      normalizedUrl: target.normalized,
      runSource: { kind: "url", url: target.url },
    };
  }

  private enqueue(id: string): void {
    if (!this.accepting) {
      return;
    }
    this.queue.push(id);
    this.pumping ??= this.pump();
  }

  private async pump(): Promise<void> {
    try {
      while (this.queue.length > 0 && this.accepting) {
        const id = this.queue.shift();
        if (id !== undefined) {
          await this.execute(id);
        }
      }
    } finally {
      this.pumping = null;
    }
  }

  private async execute(id: string): Promise<void> {
    const record = await this.store.getAnalysis(id);
    if (!record) {
      return;
    }

    const startedAt = this.now();
    await this.store.updateAnalysis(id, {
      status: "running",
      startedAt: startedAt.toISOString(),
      stage: "validating",
    });

    if (record.mode === "site") {
      await this.executeSite(id, record, startedAt);
      return;
    }

    const source: RunSource =
      record.source === "demo" && this.demoFixturePath !== undefined
        ? {
            kind: "demo",
            fixturePath: this.demoFixturePath,
            // Así la página de ejemplo puede cargar sus imágenes y su tipografía.
            siteRoot: dirname(this.demoFixturePath),
          }
        : { kind: "url", url: new URL(record.normalizedUrl) };

    const timings = new StageTimings(this.now);
    try {
      const result = await this.runner({
        source,
        capture: record.screenshots !== false,
        ...(this.runLimits !== undefined ? { limits: this.runLimits } : {}),
        ...(this.allowedPorts !== undefined ? { allowedPorts: this.allowedPorts } : {}),
        onStage: (stage: AnalysisStage) => {
          timings.mark(stage);
          this.store.updateAnalysis(id, { stage }).catch(() => undefined);
        },
      });

      await this.store.updateAnalysis(id, { stage: "processing_results" });
      const normalized = normalizeAxeResults(result.raw, {
        analysisId: id,
        detectedAt: this.now().toISOString(),
      });

      await this.store.updateAnalysis(id, { stage: "saving_report" });
      try {
        await this.store.insertFindings(id, normalized.findings);
      } catch {
        throw new AnalysisRunError("persistence_error", SAFE_MESSAGES.persistence_error);
      }
      if (result.screenshot !== undefined) {
        await this.saveScreenshots(id, [
          { index: 0, pageUrl: record.normalizedUrl, viewport: "desktop", ...result.screenshot },
        ]);
      }

      const finishedAt = this.now();
      await this.store.updateAnalysis(id, {
        status: "completed",
        stage: "completed",
        finishedAt: finishedAt.toISOString(),
        durationMs: finishedAt.getTime() - startedAt.getTime(),
        axeVersion: normalized.axeVersion,
        summary: normalized.summary,
        errorCode: null,
        errorMessage: null,
      });
      this.logger?.info?.(
        { analysisId: id, mode: "page", durationMs: timings.total(), stages: timings.report() },
        "Revisión completada",
      );
    } catch (error) {
      await this.fail(id, startedAt, error);
    }
  }

  /** Recorre varias páginas en tres viewports y consolida incidencias, QA y resumen. */
  private async executeSite(id: string, record: AnalysisRecord, startedAt: Date): Promise<void> {
    try {
      await this.store.updateAnalysis(id, { stage: "navigating" });
      const common = {
        maxPages: record.maxPages ?? DEFAULT_MAX_PAGES,
        viewports: ["desktop", "tablet", "mobile"] as const,
        capture: record.screenshots !== false,
        onChecking: () => {
          this.store.updateAnalysis(id, { stage: "running_checks" }).catch(() => undefined);
        },
        ...(this.allowedPorts !== undefined ? { allowedPorts: this.allowedPorts } : {}),
        ...(this.runLimits !== undefined ? { limits: this.runLimits } : {}),
      };
      const site =
        record.source === "demo"
          ? await runSite({ ...common, demoSiteRoot: this.demoSiteRoot ?? "" })
          : await runSite({ ...common, startUrl: record.normalizedUrl });

      await this.store.updateAnalysis(id, { stage: "processing_results" });
      const detectedAt = this.now().toISOString();
      const built = siteFindings(site, id, detectedAt);
      const findings = built.findings;
      const axeVersion = built.axeVersion;
      const passedRules = built.passedRules;

      if (!site.pages.some((page) => page.ok)) {
        const failure = site.pages.find((page) => !page.ok);
        throw new AnalysisRunError(
          failure?.ok === false ? failure.code : "navigation_failed",
          failure?.ok === false ? failure.message : "No se pudo cargar ninguna página.",
          failure?.ok === false ? failure.httpStatus : undefined,
        );
      }

      await this.store.updateAnalysis(id, { stage: "saving_report" });
      await this.store.insertFindings(id, findings);
      await this.saveScreenshots(id, siteScreenshots(site));

      const summary = summarizeFindings(findings, passedRules, site.pagesVisited);
      const finishedAt = this.now();
      await this.store.updateAnalysis(id, {
        status: "completed",
        stage: "completed",
        finishedAt: finishedAt.toISOString(),
        durationMs: finishedAt.getTime() - startedAt.getTime(),
        axeVersion,
        summary,
        errorCode: null,
        errorMessage: null,
      });
    } catch (error) {
      await this.fail(id, startedAt, error);
    }
  }

  /** Las capturas son una ayuda: si no se pueden guardar, la revisión sigue siendo válida. */
  private async saveScreenshots(
    id: string,
    screenshots: readonly ScreenshotRecord[],
  ): Promise<void> {
    try {
      await this.store.insertScreenshots(id, screenshots);
    } catch (error) {
      this.logger?.error({ analysisId: id, err: error }, "No se pudieron guardar las capturas");
    }
  }

  private async fail(id: string, startedAt: Date, error: unknown): Promise<void> {
    const code: AnalysisErrorCode =
      error instanceof AnalysisRunError ? error.code : "browser_error";
    if (!(error instanceof AnalysisRunError)) {
      this.logger?.error({ analysisId: id, err: error }, "Fallo inesperado durante el análisis");
    }
    const finishedAt = this.now();
    await this.store.updateAnalysis(id, {
      status: "failed",
      stage: null,
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      summary: null,
      errorCode: code,
      errorMessage: SAFE_MESSAGES[code],
    });
  }
}
