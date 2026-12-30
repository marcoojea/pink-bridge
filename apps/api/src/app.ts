import Fastify, { type FastifyError, type FastifyInstance } from "fastify";
import { API_VERSION, createApiError } from "@pink-bridge/shared";
import { AnalysisService } from "./analysis/service.js";
import { InMemoryAnalysisStore, type AnalysisStore } from "./analysis/store.js";
import { registerAnalysisRoutes } from "./routes/analyses.js";
import { registerReviewRoutes } from "./routes/reviews.js";
import { registerReportRoutes } from "./routes/reports.js";
import { registerCompareRoutes } from "./routes/compare.js";
import { createFixedWindowLimiter, hasBearerToken } from "./http/guards.js";
import { createDailyQuota, registerWeb, type PublicMode } from "./http/publicMode.js";
import type { AnalysisServiceOptions } from "./analysis/service.js";

export interface SecurityOptions {
  /** Si se define, toda la API (salvo /api/health) exige `Authorization: Bearer <token>`. */
  apiToken?: string;
  /** Peticiones de creación de análisis por IP y minuto. Sin valor, no hay límite. */
  createPerMinute?: number;
}

export interface BuildAppOptions {
  logger?: boolean;
  security?: SecurityOptions;
  /** Almacén del análisis. Por defecto, memoria (Fase 4). */
  store?: AnalysisStore;
  /** Abierto a cualquiera: guarda en memoria y caduca. Incompatible con `store`. */
  publicMode?: PublicMode;
  /** Carpeta con la interfaz compilada, que sirve la propia API. */
  webRoot?: string;
  /** Opciones del servicio (fixture de demo, límites, puertos, runner de pruebas…). */
  service?: Omit<AnalysisServiceOptions, "store" | "logger">;
}

const PRUNE_EVERY_MS = 60_000;
/** Con un solo trabajo a la vez, más cola que esta es una espera que nadie aguanta. */
const PUBLIC_MAX_PENDING = 5;

export interface PinkBridgeApp {
  readonly app: FastifyInstance;
  readonly service: AnalysisService;
}

export function createPinkBridge(options: BuildAppOptions = {}): PinkBridgeApp {
  const app = Fastify({
    logger: options.logger ?? false,
    bodyLimit: 16 * 1024,
    // Chrome abre conexiones por adelantado; sin esto, el cierre las espera hasta dos minutos.
    forceCloseConnections: true,
    // Tras el proxy del alojamiento, la IP real es la última que añade ese proxy.
    trustProxy: options.publicMode === undefined ? false : (_address, hop) => hop === 0,
  });

  const { publicMode } = options;
  if (publicMode !== undefined && options.store !== undefined) {
    throw new Error("El modo público no admite un almacén propio: guarda solo en memoria.");
  }
  const memory = new InMemoryAnalysisStore();
  const store = options.store ?? memory;
  const service = new AnalysisService({
    ...(publicMode === undefined ? {} : { maxPending: PUBLIC_MAX_PENDING }),
    ...options.service,
    store,
    logger: {
      error: (context, message) => {
        app.log.error(context, message);
      },
      info: (context, message) => {
        app.log.info(context, message);
      },
    },
  });

  // El límite se activa solo si se configura; el servidor lo fija siempre (PINK_BRIDGE_CREATE_PER_MINUTE).
  const createPerMinute = options.security?.createPerMinute;
  const createLimiter =
    createPerMinute !== undefined ? createFixedWindowLimiter(createPerMinute, 60_000) : null;
  const apiToken = options.security?.apiToken;

  if (publicMode !== undefined) {
    const prune = (): void => {
      const before = new Date(Date.now() - publicMode.retentionMs).toISOString();
      memory.prune(before, publicMode.maxStored);
    };
    const timer = setInterval(prune, PRUNE_EVERY_MS);
    timer.unref();
    app.addHook("onClose", (_instance, done) => {
      clearInterval(timer);
      done();
    });
  }

  app.addHook("onRequest", async (request, reply) => {
    const path = request.url.split("?")[0] ?? "";
    if (apiToken !== undefined && path.startsWith("/api/") && path !== "/api/health") {
      if (!hasBearerToken(request.headers.authorization, apiToken)) {
        return reply
          .code(401)
          .header("WWW-Authenticate", 'Bearer realm="pink-bridge"')
          .send(createApiError("unauthorized", "Se requiere autorización para usar la API."));
      }
    }
    if (
      createLimiter !== null &&
      request.method === "POST" &&
      path === "/api/analyses" &&
      !createLimiter.take(request.ip)
    ) {
      return reply
        .code(429)
        .send(
          createApiError(
            "rate_limited",
            "Has pedido demasiadas revisiones seguidas. Espera un minuto y vuelve a intentarlo.",
          ),
        );
    }
    return undefined;
  });

  app.addHook("onSend", (_request, reply, payload, done) => {
    reply.header("X-Content-Type-Options", "nosniff");
    reply.header("X-Frame-Options", "DENY");
    reply.header("Referrer-Policy", "no-referrer");
    // Identificador de la petición: el mismo aparece en los logs para seguir una incidencia.
    reply.header("X-Request-Id", _request.id);
    done(null, payload);
  });

  app.addHook("onClose", async () => {
    await service.stop();
  });

  app.get("/api/health", () => ({
    status: "ok" as const,
    service: "pink-bridge-api" as const,
    version: API_VERSION,
  }));

  registerAnalysisRoutes(
    app,
    service,
    publicMode === undefined
      ? {}
      : { privateList: true, maxPages: publicMode.maxPages, admit: createDailyQuota(publicMode) },
  );
  registerReviewRoutes(app, service);
  registerReportRoutes(app, service, { cache: publicMode === undefined });
  registerCompareRoutes(app, service);
  if (options.webRoot !== undefined) {
    registerWeb(app, options.webRoot);
  }

  app.setNotFoundHandler((_request, reply) => {
    reply.code(404).send(createApiError("not_found", "Recurso no encontrado."));
  });

  app.setErrorHandler((error: FastifyError, _request, reply) => {
    const statusCode = error.statusCode ?? 500;
    if (statusCode >= 400 && statusCode < 500) {
      reply.code(statusCode).send(createApiError("bad_request", error.message));
      return;
    }
    app.log.error({ err: error }, "Error interno no controlado");
    reply.code(500).send(createApiError("internal_error", "Error interno del servidor."));
  });

  return { app, service };
}

/** Compatibilidad con las pruebas de Fase 1: devuelve solo la instancia de Fastify. */
export function buildApp(options: BuildAppOptions = {}): FastifyInstance {
  return createPinkBridge(options).app;
}
