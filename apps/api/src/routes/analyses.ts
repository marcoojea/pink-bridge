import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import {
  createAnalysisRequestSchema,
  createApiError,
  findingsQuerySchema,
  findingsResponseSchema,
  listAnalysesQuerySchema,
  listAnalysesResponseSchema,
  type ApiError,
  type FindingsResponse,
  type ListAnalysesResponse,
  type ListScreenshotsResponse,
} from "@pink-bridge/shared";
import { AnalysisInputError } from "../analyzer/urlPolicy.js";
import { ServiceError, type AnalysisService } from "../analysis/service.js";

const idParamsSchema = z.object({ id: z.uuid() }).strict();
const imageParamsSchema = z
  .object({ id: z.uuid(), index: z.coerce.number().int().min(0).max(1000) })
  .strict();

const waitQuerySchema = z.object({ wait: z.enum(["0", "1"]).default("0") });
const WAIT_MAX_MS = 20_000;

/** Se activa si quien espera cierra la página. */
function closeSignal(reply: FastifyReply): AbortSignal {
  const controller = new AbortController();
  reply.raw.once("close", () => {
    controller.abort();
  });
  return controller.signal;
}

export interface AnalysisRouteOptions {
  /** Sin historial común: solo se listan las revisiones cuyo identificador ya se conoce. */
  readonly privateList?: boolean;
  readonly maxPages?: number;
  /** Se consulta con la IP antes de cada revisión nueva; si devuelve un error, no se hace. */
  readonly admit?: (visitor: string) => ApiError | undefined;
}

function firstMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "La solicitud no es válida.";
}

export function registerAnalysisRoutes(
  app: FastifyInstance,
  service: AnalysisService,
  options: AnalysisRouteOptions = {},
): void {
  app.post("/api/analyses", async (request, reply) => {
    const parsed = createAnalysisRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send(createApiError("validation_error", firstMessage(parsed.error)));
    }
    if (options.maxPages !== undefined && (parsed.data.maxPages ?? 1) > options.maxPages) {
      return reply
        .code(400)
        .send(
          createApiError(
            "too_many_pages",
            `Aquí se pueden revisar ${String(options.maxPages)} páginas como mucho.`,
          ),
        );
    }

    let outcome: Awaited<ReturnType<AnalysisService["create"]>>;
    try {
      outcome = await service.create(parsed.data, () => options.admit?.(request.ip));
    } catch (error) {
      if (error instanceof AnalysisInputError) {
        return reply.code(400).send(createApiError(error.code, error.message));
      }
      if (error instanceof ServiceError) {
        return reply.code(error.status).send(createApiError(error.code, error.message));
      }
      throw error;
    }
    return reply.code(outcome.created ? 202 : 200).send(outcome.analysis);
  });

  app.get("/api/analyses", async (request, reply) => {
    const parsed = listAnalysesQuerySchema.safeParse(request.query);
    if (!parsed.success) {
      return reply.code(400).send(createApiError("validation_error", firstMessage(parsed.error)));
    }
    const { limit, offset, ids } = parsed.data;
    let page: Awaited<ReturnType<AnalysisService["list"]>>;
    if (ids !== undefined || options.privateList === true) {
      const known = await service.listByIds(ids ?? []);
      page = { items: known.slice(offset, offset + limit), total: known.length };
    } else {
      page = await service.list(limit, offset);
    }
    const body: ListAnalysesResponse = {
      items: page.items,
      total: page.total,
      limit,
      offset,
    };
    return listAnalysesResponseSchema.parse(body);
  });

  app.get("/api/analyses/:id", async (request, reply) => {
    const params = idParamsSchema.safeParse(request.params);
    if (!params.success) {
      return reply.code(404).send(createApiError("not_found", "Análisis no encontrado."));
    }
    const query = waitQuerySchema.safeParse(request.query);
    const analysis =
      query.success && query.data.wait === "1"
        ? await service.waitForChange(params.data.id, WAIT_MAX_MS, closeSignal(reply))
        : await service.get(params.data.id);
    if (!analysis) {
      return reply.code(404).send(createApiError("not_found", "Análisis no encontrado."));
    }
    return analysis;
  });

  app.get("/api/analyses/:id/findings", async (request, reply) => {
    const params = idParamsSchema.safeParse(request.params);
    const query = findingsQuerySchema.safeParse(request.query);
    if (!query.success) {
      return reply.code(400).send(createApiError("validation_error", firstMessage(query.error)));
    }
    if (!params.success) {
      return reply.code(404).send(createApiError("not_found", "Análisis no encontrado."));
    }
    const findings = await service.findings(params.data.id, query.data);
    if (findings === undefined) {
      return reply.code(404).send(createApiError("not_found", "Análisis no encontrado."));
    }
    const { limit, offset } = query.data;
    const body: FindingsResponse = {
      items: findings.slice(offset, offset + limit),
      total: findings.length,
      limit,
      offset,
    };
    return findingsResponseSchema.parse(body);
  });

  app.get("/api/analyses/:id/screenshots", async (request, reply) => {
    const params = idParamsSchema.safeParse(request.params);
    const items = params.success ? await service.screenshots(params.data.id) : undefined;
    if (items === undefined) {
      return reply.code(404).send(createApiError("not_found", "Análisis no encontrado."));
    }
    const body: ListScreenshotsResponse = { items };
    return body;
  });

  app.get("/api/analyses/:id/screenshots/:index", async (request, reply) => {
    const params = imageParamsSchema.safeParse(request.params);
    const image = params.success
      ? await service.screenshotImage(params.data.id, params.data.index)
      : undefined;
    if (image === undefined) {
      return reply.code(404).send(createApiError("not_found", "Captura no encontrada."));
    }
    // La captura puede mostrar datos de la página: ni se guarda en cachés ni la carga otro origen.
    return reply
      .header("Cache-Control", "no-store")
      .header("Cross-Origin-Resource-Policy", "same-origin")
      .type("image/jpeg")
      .send(image);
  });

  app.delete("/api/analyses/:id/screenshots", async (request, reply) => {
    const params = idParamsSchema.safeParse(request.params);
    if (!params.success || !(await service.deleteScreenshots(params.data.id))) {
      return reply.code(404).send(createApiError("not_found", "Análisis no encontrado."));
    }
    return reply.code(204).send();
  });
}
