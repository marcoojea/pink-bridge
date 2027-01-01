/// <reference lib="dom" />
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

const VIDEO_DIR = join(tmpdir(), "pink-bridge-docs-video");
const SIZE = { width: 1280, height: 800 };

/** Rótulo fijo que explica cada paso, con tiempo para leerlo. */
async function say(page: Page, text: string, ms = 4500): Promise<void> {
  await page.evaluate((message) => {
    let box = document.getElementById("demo-caption");
    if (!box) {
      box = document.createElement("div");
      box.id = "demo-caption";
      box.style.cssText =
        "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;max-width:90%;padding:12px 20px;border-radius:10px;background:#111;color:#fff;font:600 22px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 6px 24px #0006";
      document.body.append(box);
    }
    box.textContent = message;
  }, text);
  await page.waitForTimeout(ms);
}

const scrollTo = async (page: Page, selector: string): Promise<void> => {
  await page
    .locator(selector)
    .first()
    .evaluate((element) => {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  await page.waitForTimeout(900);
};

// Solo usa el sitio de demostración del repositorio: ni URLs externas ni datos personales.
test("graba el vídeo de demostración del README", async ({ browser }) => {
  test.setTimeout(180_000);
  mkdirSync(VIDEO_DIR, { recursive: true });
  const context = await browser.newContext({
    viewport: SIZE,
    colorScheme: "light",
    recordVideo: { dir: VIDEO_DIR, size: SIZE },
  });
  const page = await context.newPage();

  await page.goto("/#/");
  await say(page, "Pink Bridge revisa la accesibilidad de una web en un navegador real", 4000);
  await page.getByRole("button", { name: "Ver un ejemplo" }).click();
  await say(page, "Analizando una página de ejemplo…", 1500);
  await expect(
    page.getByRole("heading", { level: 1, name: "Hay 2 cosas que impiden usar esta web" }),
  ).toBeVisible({ timeout: 60_000 });
  await say(page, "Primero, lo que impide usarla, sin jerga");

  await scrollTo(page, ".results-columns");
  await say(page, "Cada problema está numerado sobre la captura de la página");
  await page.getByRole("button", { name: /Una imagen no tiene descripción.*Impide/ }).click();
  await say(page, "Y explica a quién afecta y cómo se arregla", 5500);

  await scrollTo(page, "#titulo-criterios");
  await say(page, "Lo que un programa no ve: los 55 criterios WCAG 2.2, guiados");
  await page.getByRole("button", { name: "Comprobar el siguiente" }).click();
  await say(page, "Tú decides: cumple, falla o no aplica, con una nota como prueba", 5500);

  const guided = page.locator("summary", { hasText: "Pruebas guiadas" });
  await guided.click();
  await page.locator("#criterio-sr-headings").click();
  await scrollTo(page, "#criterio-sr-title");
  await say(page, "Y pruebas con lector de pantalla, paso a paso", 5500);

  const id = new URL(page.url()).hash.split("?")[0]?.split("/").pop() ?? "";
  const report = await page.request.get(`/api/analyses/${id}/report?format=html&images=1`);
  expect(report.ok()).toBeTruthy();
  await page.setContent(await report.text());
  await say(page, "Al final, un informe para entregar al cliente");
  await page.mouse.wheel(0, 900);
  await say(page, "Lo no comprobado nunca sale como superado", 4000);

  const video = page.video();
  await context.close();
  if (video !== null) {
    await video.saveAs(join(VIDEO_DIR, "demo.webm"));
  }
});
