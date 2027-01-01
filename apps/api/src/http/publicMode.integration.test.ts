import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { listAnalysesResponseSchema } from "@pink-bridge/shared";
import { createPinkBridge, type PinkBridgeApp } from "../app.js";
import { InMemoryAnalysisStore, type AnalysisRecord } from "../analysis/store.js";
import { createDailyQuota, PUBLIC_DEFAULTS, type PublicMode } from "./publicMode.js";

let bridge: PinkBridgeApp | undefined;
let release: (() => void) | undefined;

afterEach(async () => {
  release?.();
  release = undefined;
  await bridge?.app.close();
  bridge = undefined;
});

/** Revisión que falla enseguida (o cuando se la suelta): aquí importa el servicio, no el análisis. */
async function open(mode: Partial<PublicMode> = {}, hold = false): Promise<PinkBridgeApp> {
  bridge = createPinkBridge({
    publicMode: { ...PUBLIC_DEFAULTS, ...mode },
    service: {
      runner: async () => {
        if (hold) {
          await new Promise<void>((resolve) => {
            release = resolve;
          });
        }
        throw new Error("sin navegador en esta prueba");
      },
    },
  });
  await bridge.app.ready();
  return bridge;
}

function create({ app }: PinkBridgeApp, extra: Record<string, unknown> = {}, from = "203.0.113.1") {
  return app.inject({
    method: "POST",
    url: "/api/analyses",
    headers: { "x-forwarded-for": from },
    payload: {
      url: "https://example.com/",
      submissionToken: randomUUID(),
      ...extra,
    },
  });
}

const codeOf = (response: { json: () => unknown }) =>
  (response.json() as { error: { code: string } }).error.code;

describe("modo público: cada persona ve solo lo suyo", () => {
  it("la lista está vacía si no se dice qué revisiones se conocen", async () => {
    const app = await open();
    const mine = (await create(app)).json<{ id: string }>().id;
    const other = (await create(app)).json<{ id: string }>().id;
    await app.service.drain();

    const none = listAnalysesResponseSchema.parse((await app.app.inject("/api/analyses")).json());
    expect(none).toMatchObject({ items: [], total: 0 });

    const known = listAnalysesResponseSchema.parse(
      (await app.app.inject(`/api/analyses?ids=${mine},${randomUUID()}`)).json(),
    );
    expect(known.items.map((item) => item.id)).toEqual([mine]);
    expect(known.items.map((item) => item.id)).not.toContain(other);
  });

  it("rechaza identificadores mal formados", async () => {
    const app = await open();
    expect((await app.app.inject("/api/analyses?ids=uno,dos")).statusCode).toBe(400);
  });

  it("no admite un almacén en disco", () => {
    expect(() =>
      createPinkBridge({ publicMode: PUBLIC_DEFAULTS, store: new InMemoryAnalysisStore() }),
    ).toThrow("modo público");
  });
});

describe("modo público: límites", () => {
  it("limita por visitante, según la IP que añade el proxy del alojamiento", async () => {
    const app = await open({ perVisitorPerDay: 1 });
    expect((await create(app)).statusCode).toBe(202);
    const again = await create(app);
    expect(again.statusCode).toBe(429);
    expect(codeOf(again)).toBe("daily_limit");
    // Inventarse una cabecera no sirve: solo cuenta la última dirección.
    expect((await create(app, {}, "198.51.100.7, 203.0.113.1")).statusCode).toBe(429);
    expect((await create(app, {}, "203.0.113.2")).statusCode).toBe(202);
  });

  it("para al llegar al tope diario entre todas las visitas", async () => {
    const app = await open({ perDay: 1 });
    expect((await create(app)).statusCode).toBe(202);
    const full = await create(app, {}, "203.0.113.2");
    expect(full.statusCode).toBe(429);
    expect(codeOf(full)).toBe("service_full");
  });

  it("una petición mal hecha no gasta el cupo", async () => {
    const app = await open({ perVisitorPerDay: 1 });
    expect((await create(app, { url: "no es una web" })).statusCode).toBe(400);
    const many = await create(app, { maxPages: 4 });
    expect(many.statusCode).toBe(400);
    expect(codeOf(many)).toBe("too_many_pages");
    expect((await create(app, { maxPages: 3 })).statusCode).toBe(202);
  });

  it("el cupo vuelve al día siguiente", () => {
    let now = 0;
    const quota = createDailyQuota({ ...PUBLIC_DEFAULTS, perVisitorPerDay: 1 }, () => now);
    expect(quota("a")).toBeUndefined();
    expect(quota("a")?.error.code).toBe("daily_limit");
    now = 24 * 60 * 60 * 1000;
    expect(quota("a")).toBeUndefined();
  });
});

describe("caducidad en memoria", () => {
  it("borra lo antiguo y lo que no cabe, y nunca lo que está en marcha", async () => {
    const app = await open();
    const store = new InMemoryAnalysisStore();
    const id = (await create(app)).json<{ id: string }>().id;
    await app.service.drain();
    const base = await app.service.get(id);
    if (base === undefined) {
      throw new Error("falta la revisión");
    }
    const add = async (finishedAt: string | null) => {
      const copy = { ...base, id: randomUUID(), submissionToken: randomUUID(), finishedAt };
      await store.insertAnalysis(copy as AnalysisRecord);
      return copy.id;
    };
    const old = await add("2026-01-01T00:00:00.000Z");
    const extra = await add("2026-01-02T10:00:00.000Z");
    const recent = await add("2026-01-02T11:00:00.000Z");
    const running = await add(null);
    const review = { criterion: "1.1.1", status: "pass" as const, note: null, updatedAt: old };
    await store.upsertCriterionReview(old, review);
    await store.upsertCriterionReview(recent, review);

    expect(store.prune("2026-01-02T00:00:00.000Z", 1)).toBe(2);
    expect(await store.getAnalysis(old)).toBeUndefined();
    expect(await store.getAnalysis(extra)).toBeUndefined();
    expect(await store.getAnalysis(recent)).toBeDefined();
    expect(await store.getAnalysis(running)).toBeDefined();
    expect(await store.listCriterionReviews(old)).toEqual([]);
    expect(await store.listCriterionReviews(recent)).toEqual([review]);
  });
});

describe("espera hasta que cambie", () => {
  it("responde cuando la revisión termina", async () => {
    const app = await open({}, true);
    const id = (await create(app)).json<{ id: string }>().id;
    await expect.poll(async () => (await app.service.get(id))?.status).toBe("running");

    const waiting = app.app.inject(`/api/analyses/${id}?wait=1`);
    setTimeout(() => release?.(), 300);
    const response = await waiting;
    expect(response.json<{ status: string }>().status).toBe("failed");
  });

  it("no se queda esperando más del máximo ni si se cierra la página", async () => {
    const app = await open({}, true);
    const id = (await create(app)).json<{ id: string }>().id;
    await expect.poll(async () => (await app.service.get(id))?.status).toBe("running");
    expect((await app.service.waitForChange(id, 50))?.status).toBe("running");
    const closed = AbortSignal.abort();
    expect((await app.service.waitForChange(id, 60_000, closed))?.status).toBe("running");
    expect(await app.service.waitForChange(randomUUID(), 60_000)).toBeUndefined();
  });
});

describe("la propia API sirve la interfaz", () => {
  it("entrega la página con sus protecciones y deja la API como estaba", async () => {
    const root = mkdtempSync(join(tmpdir(), "pink-bridge-web-"));
    try {
      mkdirSync(join(root, "assets"));
      writeFileSync(join(root, "index.html"), "<!doctype html><title>Pink Bridge</title>");
      writeFileSync(join(root, "assets", "app-abc.js"), "export {};");
      bridge = createPinkBridge({ webRoot: root });
      const { app } = bridge;
      await app.ready();

      const home = await app.inject("/");
      expect(home.statusCode).toBe(200);
      expect(home.body).toContain("Pink Bridge");
      expect(home.headers["content-security-policy"]).toContain("default-src 'self'");
      expect(home.headers["cache-control"]).toContain("must-revalidate");

      const asset = await app.inject("/assets/app-abc.js");
      expect(asset.headers["cache-control"]).toContain("immutable");
      expect((await app.inject("/api/health")).statusCode).toBe(200);
      expect((await app.inject("/no-existe")).statusCode).toBe(404);
      expect((await app.inject("/..%2f..%2fetc%2fpasswd")).statusCode).not.toBe(200);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
