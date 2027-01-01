import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromium } from "playwright";
import {
  listScreenshotsResponseSchema,
  type AffectedNode,
  type Finding,
} from "@pink-bridge/shared";
import { createPinkBridge, type PinkBridgeApp } from "../app.js";
import { MAX_CAPTURE_HEIGHT } from "../analyzer/capture.js";
import { openDatabase, SqliteAnalysisStore } from "../persistence/sqlite.js";

const FIXTURE = fileURLToPath(
  new URL("../../../../tests/fixtures/capture/index.html", import.meta.url),
);

let bridge: PinkBridgeApp;
let id: string;
let findings: Finding[] = [];

async function audit(extra: Record<string, unknown> = {}): Promise<string> {
  const created = await bridge.app.inject({
    method: "POST",
    url: "/api/analyses",
    payload: { target: "demo", submissionToken: randomUUID(), ...extra },
  });
  await bridge.service.drain();
  return created.json<{ id: string }>().id;
}

async function list(analysisId: string) {
  const response = await bridge.app.inject(`/api/analyses/${analysisId}/screenshots`);
  return listScreenshotsResponseSchema.parse(response.json()).items;
}

/** Color de un punto de la captura, leído con el propio navegador. */
async function pixels(jpeg: Buffer, points: [number, number][]): Promise<number[][]> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    return await page.evaluate<number[][]>(`(async () => {
      const image = new Image();
      image.src = "data:image/jpeg;base64,${jpeg.toString("base64")}";
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      return ${JSON.stringify(points)}.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data]);
    })()`);
  } finally {
    await browser.close();
  }
}

beforeAll(async () => {
  bridge = createPinkBridge({
    store: new SqliteAnalysisStore(openDatabase(":memory:")),
    service: { demoFixturePath: FIXTURE },
  });
  await bridge.app.ready();
  id = await audit();
  findings = (await bridge.service.findings(id, {})) ?? [];
}, 120_000);

afterAll(async () => {
  await bridge.app.close();
});

describe("capturas de una revisión", () => {
  it("guarda una captura recortada a la altura máxima", async () => {
    expect(await list(id)).toEqual([
      {
        index: 0,
        pageUrl: "https://demo.pinkbridge.test/",
        viewport: "desktop",
        width: 1280,
        height: MAX_CAPTURE_HEIGHT,
        keyboard: expect.objectContaining({ complete: true }) as unknown,
      },
    ]);
  });

  it("anota dónde está cada elemento y solo si se ve", () => {
    const nodes: AffectedNode[] =
      findings.find((finding) => finding.ruleId === "button-name")?.nodes ?? [];
    const box = (selector: string) => nodes.find((node) => node.selector === selector)?.box;
    expect(nodes).toHaveLength(3);
    expect(box("#visible")).toEqual({ x: 40, y: 100, width: 200, height: 60 });
    expect(box("#escondido")).toBeUndefined();
    expect(box("#profundo")).toBeUndefined();
  });

  it("no señala un sitio concreto si el problema es de toda la página", () => {
    const language = findings.find((finding) => finding.ruleId === "html-has-lang");
    expect(language?.nodes).toHaveLength(1);
    expect(language?.nodes[0]?.box).toBeUndefined();
  });

  it("tapa lo escrito en los campos y deja ver los vacíos", async () => {
    const response = await bridge.app.inject(`/api/analyses/${id}/screenshots/0`);
    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toBe("image/jpeg");
    expect(response.headers["cache-control"]).toBe("no-store");

    const [filled, empty] = await pixels(response.rawPayload, [
      [200, 330],
      [200, 530],
    ]);
    // Rojo tapado de gris: los tres canales quedan parecidos.
    expect(
      Math.max(...(filled ?? []).slice(0, 3)) - Math.min(...(filled ?? []).slice(0, 3)),
    ).toBeLessThan(20);
    // Verde a la vista.
    expect(empty?.[1]).toBeGreaterThan(220);
    expect(empty?.[0]).toBeLessThan(40);
  }, 60_000);

  it("el informe lleva las capturas solo si se piden", async () => {
    const report = (query: string) =>
      bridge.app.inject(`/api/analyses/${id}/report?format=html${query}`);
    expect((await report("")).body).not.toContain("data:image/jpeg");

    const withImages = await report("&images=1");
    expect(withImages.headers["content-security-policy"]).toContain("img-src data:");
    expect(withImages.body).toContain("data:image/jpeg;base64,");
    expect(withImages.body).toContain('<rect x="40" y="100" width="200" height="60"');
    // Pedirlo una vez no deja las capturas en la caché del informe normal.
    expect((await report("")).body).not.toContain("data:image/jpeg");
    expect((await report("&images=x")).statusCode).toBe(400);
  });

  it("no guarda capturas si se pide, y el resto de la revisión es igual", async () => {
    const without = await audit({ screenshots: false });
    expect(await list(without)).toEqual([]);
    const other = (await bridge.service.findings(without, {})) ?? [];
    expect(other.map((finding) => finding.fingerprint)).toEqual(
      findings.map((finding) => finding.fingerprint),
    );
    expect(other.flatMap((finding) => finding.nodes).some((node) => node.box)).toBe(false);
  }, 120_000);

  it("borra las capturas y conserva las incidencias", async () => {
    const response = await bridge.app.inject({
      method: "DELETE",
      url: `/api/analyses/${id}/screenshots`,
    });
    expect(response.statusCode).toBe(204);
    expect(await list(id)).toEqual([]);
    expect((await bridge.app.inject(`/api/analyses/${id}/screenshots/0`)).statusCode).toBe(404);
    expect(await bridge.service.findings(id, {})).toHaveLength(findings.length);
  });

  it("responde 404 a una revisión o una captura que no existen", async () => {
    const missing = `/api/analyses/${randomUUID()}/screenshots`;
    expect((await bridge.app.inject(missing)).statusCode).toBe(404);
    expect((await bridge.app.inject(`${missing}/0`)).statusCode).toBe(404);
    expect((await bridge.app.inject(`${missing}/x`)).statusCode).toBe(404);
    expect((await bridge.app.inject({ method: "DELETE", url: missing })).statusCode).toBe(404);
  });
});
