import { createHash } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { createApiError, DEFAULT_LANGUAGE, languageSchema } from "@pink-bridge/shared";
import type { AnalysisService } from "../analysis/service.js";
import { ServiceError } from "../analysis/service.js";
import { buildAgentPrompts } from "../reports/agentPrompts.js";
import { buildReport, REPORT_CSP, renderReportHtml, renderReportJson } from "../reports/report.js";

const paramsSchema = z.object({ id: z.uuid() }).strict();
const querySchema = z
  .object({
    format: z.enum(["json", "html"]).default("json"),
    lang: languageSchema.default(DEFAULT_LANGUAGE),
    /** Incluir las capturas en el HTML. Hay que pedirlo: pueden enseñar datos de la página. */
    images: z.enum(["0", "1"]).default("0"),
  })
  .strict();
const promptQuerySchema = z.object({ lang: languageSchema.default(DEFAULT_LANGUAGE) }).strict();

const REPORT_CACHE_SIZE = 50;

function digest(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

/** Caché acotada: descarta la entrada más antigua al superar el tamaño. */
function rememberReport(cache: Map<string, string>, key: string, body: string): void {
  cache.set(key, body);
  if (cache.size > REPORT_CACHE_SIZE) {
    const oldest = cache.keys().next();
    if (oldest.value !== undefined) {
      cache.delete(oldest.value);
    }
  }
}

export function registerReportRoutes(
  app: FastifyInstance,
  service: AnalysisService,
  options: { readonly cache: boolean } = { cache: true },
): void {
  const reportCache = new Map<string, string>();
  app.get("/api/analyses/:id/report", async (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    const query = querySchema.safeParse(request.query);
    if (!query.success) {
      return reply
        .code(400)
        .send(
          createApiError(
            "validation_error",
            "El formato debe ser json o html, y el idioma, es o en.",
          ),
        );
    }
    if (!params.success) {
      return reply.code(404).send(createApiError("not_found", "Análisis no encontrado."));
    }

    try {
      const data = await service.reportData(params.data.id);
      if (!data) {
        return await reply.code(404).send(createApiError("not_found", "Análisis no encontrado."));
      }
      const filename = `pink-bridge-${params.data.id}.${query.data.format}`;
      // Un análisis completado no cambia; solo cambian sus revisiones. La clave lo refleja.
      const key = `${params.data.id}|${query.data.format}|${query.data.lang}|${digest([data.reviews, data.criteria])}`;
      // Con capturas pesa varios MB: ni se guarda en la caché ni se busca en ella.
      const captures =
        query.data.format === "html" && query.data.images === "1"
          ? await service.screenshotsWithImages(params.data.id)
          : [];
      let body = captures.length === 0 ? reportCache.get(key) : undefined;
      if (body === undefined) {
        const model = buildReport(
          data.analysis,
          data.findings,
          data.reviews,
          new Date().toISOString(),
          query.data.lang,
          data.criteria,
        );
        body =
          query.data.format === "html"
            ? renderReportHtml(model, data.findings, captures)
            : renderReportJson(model);
        if (options.cache && captures.length === 0) {
          rememberReport(reportCache, key, body);
        }
      }

      if (query.data.format === "html") {
        return await reply
          .header("content-type", "text/html; charset=utf-8")
          .header("content-security-policy", REPORT_CSP)
          .header("content-disposition", `attachment; filename="${filename}"`)
          .send(body);
      }
      return await reply
        .header("content-type", "application/json; charset=utf-8")
        .header("content-disposition", `attachment; filename="${filename}"`)
        .send(body);
    } catch (error) {
      if (error instanceof ServiceError) {
        return reply.code(error.status).send(createApiError(error.code, error.message));
      }
      throw error;
    }
  });

  app.get("/api/analyses/:id/agent-prompts", async (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    const query = promptQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply
        .code(400)
        .send(createApiError("validation_error", "El idioma debe ser es o en."));
    }
    if (!params.success) {
      return reply.code(404).send(createApiError("not_found", "Análisis no encontrado."));
    }
    try {
      const data = await service.reportData(params.data.id);
      if (!data) {
        return await reply.code(404).send(createApiError("not_found", "Análisis no encontrado."));
      }
      const markdown = buildAgentPrompts(
        data.analysis,
        data.findings,
        data.reviews,
        query.data.lang,
      );
      return await reply
        .header("content-type", "text/markdown; charset=utf-8")
        .header(
          "content-disposition",
          `attachment; filename="pink-bridge-${params.data.id}-agente.md"`,
        )
        .send(markdown);
    } catch (error) {
      if (error instanceof ServiceError) {
        return reply.code(error.status).send(createApiError(error.code, error.message));
      }
      throw error;
    }
  });
}
