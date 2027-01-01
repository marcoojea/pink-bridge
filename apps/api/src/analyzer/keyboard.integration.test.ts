import { readFile } from "node:fs/promises";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, type Browser } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { walkKeyboard, WALK_MS, type KeyboardWalk } from "./keyboard.js";
import type { RawAxeRule } from "./normalize.js";
import { runAnalysis } from "./runAnalysis.js";

const FIXTURE = fileURLToPath(
  new URL("../../../../tests/fixtures/keyboard/index.html", import.meta.url),
);

let browser: Browser;

beforeAll(async () => {
  browser = await chromium.launch();
}, 60_000);

afterAll(async () => {
  await browser.close();
});

async function walkFixture(hash: string, budgetMs = WALK_MS): Promise<KeyboardWalk | null> {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.goto(pathToFileURL(FIXTURE).href + hash);
    return await walkKeyboard(page, budgetMs);
  } finally {
    await page.close();
  }
}

/** Selectores señalados por cada regla. */
function found(rules: readonly RawAxeRule[] = []): Record<string, string[]> {
  return Object.fromEntries(
    rules.map((rule) => [rule.id, rule.nodes.map(({ target }) => String(target[0]))]),
  );
}

describe("recorrido con el teclado (integración con Chromium)", () => {
  it("encuentra el atasco y no opina de lo que queda detrás", async () => {
    const walk = await walkFixture("");
    expect(found(walk?.violations)).toEqual({
      "keyboard-trap": ["#code"],
      "keyboard-focus-visible": ["#invisible"],
    });
    expect(found(walk?.incomplete)).toEqual({ "keyboard-order": ["#order-second"] });
  }, 60_000);

  it("sin atasco, encuentra lo que el tabulador no alcanza y deja lo dudoso para revisar", async () => {
    const walk = await walkFixture("#sin-atasco");
    expect(found(walk?.violations)).toEqual({
      "keyboard-focus-visible": ["#invisible"],
      "keyboard-unreachable": ["#fake"],
    });
    expect(found(walk?.incomplete)).toEqual({
      "keyboard-unreachable": ["#listener"],
      "keyboard-order": ["#order-second"],
    });
  }, 60_000);

  it("la raya que dibuja el foco en un enlace vacío no cuenta como foco visible", async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    try {
      await page.setContent(`<!doctype html><html lang="es"><style>
        a:focus { outline: 2px solid #000; }
        #photo span { position: absolute; top: 200px; width: 80px; height: 40px; background: #ccc; }
        #check { position: absolute; width: 1px; height: 1px; opacity: 0; }
        #check:focus + label { background: #ff0; }
        </style><p>Ver <a id="empty" href="/vacio"></a></p>
        <a id="photo" href="/foto"><span></span></a>
        <input id="check" type="checkbox"><label for="check">Acepto</label></html>`);
      const walk = await walkKeyboard(page, WALK_MS);
      expect(found(walk?.violations)).toEqual({ "keyboard-focus-visible": ["#empty"] });
    } finally {
      await page.close();
    }
  }, 60_000);

  it("empieza por los enlaces con tabindex positivo, como el navegador", async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    try {
      await page.setContent(`<!doctype html><html lang="es"><a href="/menu">Menú</a>
        <a id="skip" href="#main" tabindex="1">Saltar al contenido</a>
        <main id="main"><a href="/uno">Uno</a></main></html>`);
      const walk = await walkKeyboard(page, WALK_MS);
      expect(found(walk?.violations)).toEqual({});
      expect(found(walk?.incomplete)).not.toHaveProperty("keyboard-unreachable");
      expect((await walk?.measure(() => null))?.stops).toHaveLength(3);
      expect(await page.locator("span").count()).toBe(0);
    } finally {
      await page.close();
    }
  }, 60_000);

  it("da lo mismo en diez recorridos seguidos de la web de ejemplo", async () => {
    const demo = new URL("../../../../tests/fixtures/demo/index.html", import.meta.url);
    const html = await readFile(demo, "utf8");
    for (let round = 0; round < 10; round += 1) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
      try {
        await page.setContent(html);
        const walk = await walkKeyboard(page, WALK_MS);
        expect(Object.keys(found(walk?.violations)).sort(), `recorrido ${String(round)}`).toEqual([
          "keyboard-focus-visible",
          "keyboard-unreachable",
        ]);
      } finally {
        await page.close();
      }
    }
  }, 60_000);

  it("sin tiempo para recorrerla, no da ningún resultado", async () => {
    expect(await walkFixture("", 100)).toBeNull();
  }, 60_000);

  it("solo recorre la página en escritorio", async () => {
    const { raw, screenshot } = await runAnalysis({
      source: { kind: "demo", fixturePath: FIXTURE },
      viewport: { width: 390, height: 844 },
      capture: true,
    });
    expect(raw.violations.filter(({ id }) => id.startsWith("keyboard-"))).toEqual([]);
    expect(screenshot).toBeDefined();
    expect(screenshot).not.toHaveProperty("keyboard");
  }, 120_000);

  it("una página que navega al recibir el foco no se lleva el recorrido a otro sitio", async () => {
    const directory = mkdtempSync(join(tmpdir(), "pink-bridge-teclado-"));
    try {
      const fixturePath = join(directory, "index.html");
      writeFileSync(
        fixturePath,
        `<!doctype html><html lang="es"><title>Salta</title><main><h1>Salta</h1>
        <a id="one" href="/uno" onfocus="location.href = '/?salto'">Uno</a>
        <a id="two" href="/dos">Dos</a></main></html>`,
      );
      const { finalUrl, screenshot } = await runAnalysis({
        source: { kind: "demo", fixturePath },
        capture: true,
      });
      expect(finalUrl).toBe("https://demo.pinkbridge.test/");
      expect(screenshot?.keyboard?.complete).toBe(true);
      expect(screenshot?.keyboard?.stops).toHaveLength(2);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);
});
