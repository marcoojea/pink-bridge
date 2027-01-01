import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  apiErrorSchema,
  criterionReviewSchema,
  criterionReviewsResponseSchema,
} from "@pink-bridge/shared";
import { createPinkBridge, type PinkBridgeApp } from "../app.js";

const FIXTURE = fileURLToPath(
  new URL("../../../../tests/fixtures/demo/index.html", import.meta.url),
);

let bridge: PinkBridgeApp;
let analysisId: string;

async function createDemo(): Promise<string> {
  const created = await bridge.app.inject({
    method: "POST",
    url: "/api/analyses",
    headers: { "content-type": "application/json" },
    payload: { target: "demo", submissionToken: randomUUID() },
  });
  return created.json<{ id: string }>().id;
}

beforeAll(async () => {
  bridge = createPinkBridge({ service: { demoFixturePath: FIXTURE } });
  await bridge.app.ready();
  analysisId = await createDemo();
  await bridge.service.drain();
}, 120_000);

afterAll(async () => {
  await bridge.app.close();
});

function patch(criterion: string, payload: Record<string, unknown>, id = analysisId) {
  return bridge.app.inject({
    method: "PATCH",
    url: `/api/analyses/${id}/criteria/${criterion}`,
    headers: { "content-type": "application/json" },
    payload,
  });
}

function list(id = analysisId) {
  return bridge.app.inject({ method: "GET", url: `/api/analyses/${id}/criteria` });
}

describe("revisión de criterios", () => {
  it("guarda el resultado, lo reemplaza y no toca las incidencias", async () => {
    const before = await bridge.service.findings(analysisId, {});
    expect((await patch("2.4.5", { status: "pass" })).statusCode).toBe(200);
    const response = await patch("2.4.5", { status: "fail", note: " No hay buscador ni mapa. " });
    expect(criterionReviewSchema.parse(response.json())).toMatchObject({
      criterion: "2.4.5",
      status: "fail",
      note: "No hay buscador ni mapa.",
    });
    const { items } = criterionReviewsResponseSchema.parse((await list()).json());
    expect(items.filter(({ criterion }) => criterion === "2.4.5")).toHaveLength(1);
    expect(await bridge.service.findings(analysisId, {})).toEqual(before);
  });

  it("exige una explicación cuando la revisión automática no respalda el resultado", async () => {
    // La página demo tiene una imagen sin texto alternativo (1.1.1) y nada automático en 1.2.1.
    for (const [criterion, status] of [
      ["1.1.1", "pass"],
      ["1.1.1", "not_applicable"],
      ["1.2.1", "fail"],
    ] as const) {
      const rejected = await patch(criterion, { status, note: "  " });
      expect(rejected.statusCode).toBe(400);
      expect(apiErrorSchema.parse(rejected.json()).error.code).toBe("validation_error");
    }
    expect((await patch("1.1.1", { status: "fail" })).statusCode).toBe(200);
  });

  it("un informe ya generado recoge el criterio que se guarda después", async () => {
    const report = async () =>
      (
        await bridge.app.inject({
          method: "GET",
          url: `/api/analyses/${analysisId}/report?format=html&lang=es`,
        })
      ).body;
    const note = "Probado girando el móvil.";
    expect(await report()).not.toContain(note);
    expect((await patch("1.3.4", { status: "pass", note })).statusCode).toBe(200);
    expect(await report()).toContain(note);
  });

  it("rechaza datos no válidos, criterios que no existen y análisis desconocidos", async () => {
    expect((await patch("1.1.1", { status: "ok" })).statusCode).toBe(400);
    expect((await patch("4.1.1", { status: "pass" })).statusCode).toBe(404);
    expect((await patch("1.1.1", { status: "pass" }, randomUUID())).statusCode).toBe(404);
    expect((await list(randomUUID())).statusCode).toBe(404);
    expect((await list("no-es-un-id")).statusCode).toBe(404);
  });

  it("no deja revisar un análisis sin terminar", async () => {
    const pending = await createDemo();
    const response = await patch("2.4.5", { status: "pass" }, pending);
    await bridge.service.drain();
    expect(response.statusCode).toBe(409);
  }, 120_000);
});
