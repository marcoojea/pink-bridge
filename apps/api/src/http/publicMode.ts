import fastifyStatic from "@fastify/static";
import { createApiError, type ApiError } from "@pink-bridge/shared";
import type { FastifyInstance } from "fastify";
import { createFixedWindowLimiter } from "./guards.js";

/**
 * Modo público: cualquiera puede revisar una web sin cuenta. No hay historial común (cada persona
 * conserva los identificadores de sus revisiones), nada se escribe en disco y todo caduca.
 */
export interface PublicMode {
  /** Carpeta con la interfaz compilada, que sirve la propia API. */
  readonly webRoot?: string;
  readonly perVisitorPerDay: number;
  /** Tope diario entre todas las visitas: protege el gasto del alojamiento. */
  readonly perDay: number;
  readonly maxPages: number;
  readonly retentionMs: number;
  /** Revisiones terminadas que se conservan a la vez, para acotar la memoria. */
  readonly maxStored: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export const PUBLIC_DEFAULTS: PublicMode = {
  perVisitorPerDay: 10,
  perDay: 50,
  maxPages: 3,
  retentionMs: DAY_MS,
  maxStored: 30,
};

/** Cuenta una revisión válida. Devuelve el motivo si ya no caben más hoy. */
export function createDailyQuota(
  mode: PublicMode,
  now: () => number = Date.now,
): (visitor: string) => ApiError | undefined {
  const visitors = createFixedWindowLimiter(mode.perVisitorPerDay, DAY_MS, now);
  const total = createFixedWindowLimiter(mode.perDay, DAY_MS, now);
  return (visitor) => {
    if (!visitors.take(visitor)) {
      return createApiError(
        "daily_limit",
        "Has llegado al máximo de revisiones de hoy. Vuelve mañana.",
      );
    }
    if (!total.take("total")) {
      return createApiError(
        "service_full",
        "Hoy ya se han hecho todas las revisiones gratuitas. Vuelve mañana.",
      );
    }
    return undefined;
  };
}

const PAGE_CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob:",
  "style-src 'self' 'unsafe-inline'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** La interfaz usa rutas con almohadilla: basta con servir los ficheros tal cual. */
export function registerWeb(app: FastifyInstance, webRoot: string): void {
  void app.register(fastifyStatic, {
    root: webRoot,
    cacheControl: false,
    setHeaders: (reply, path) => {
      // Vite pone una huella en el nombre de cada recurso: solo index.html cambia de contenido.
      const hashed = path.includes("/assets/");
      reply.header(
        "Cache-Control",
        hashed ? "public, max-age=31536000, immutable" : "public, max-age=0, must-revalidate",
      );
      reply.header("Content-Security-Policy", PAGE_CSP);
    },
  });
}
