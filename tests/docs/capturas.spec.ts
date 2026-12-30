import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "@playwright/test";

// Carpeta de salida de las capturas que se versionan en el repositorio.
const IMG = resolve("docs/img");
const VIDEO_DIR = join(tmpdir(), "pink-bridge-docs-video");

test("genera capturas del flujo y un vídeo para el GIF", async ({ browser }) => {
  mkdirSync(IMG, { recursive: true });
  mkdirSync(VIDEO_DIR, { recursive: true });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 860 },
    colorScheme: "light",
    recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 860 } },
  });
  const page = await context.newPage();

  // 1. Inicio.
  await page.goto("/#/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "¿Puede usar tu web todo el mundo?",
  );
  await page.screenshot({ path: join(IMG, "01-inicio.png") });

  // 2. Resultados con filtro.
  await page.getByRole("button", { name: "Ver un ejemplo" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Hay 2 cosas que impiden usar esta web" }),
  ).toBeVisible({ timeout: 60_000 });
  await page.locator("summary", { hasText: "Más opciones" }).click();
  await page.getByLabel("Gravedad").selectOption("critical");
  await expect(page.getByRole("status").filter({ hasText: "Mostrando" })).toBeVisible();
  await page.screenshot({ path: join(IMG, "02-resultados-filtrados.png"), fullPage: true });

  // La captura con sus números y la lista, en los dos idiomas: es lo que enseñan los README.
  const list = page.locator(".results-columns");
  await list.screenshot({ path: join(IMG, "es-problemas.png") });
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Showing" })).toBeVisible();
  await list.screenshot({ path: join(IMG, "en-problems.png") });
  await page.getByRole("button", { name: "Español" }).click();

  // 3. Detalle de una incidencia.
  await page.getByRole("button", { name: /Una imagen no tiene descripción.*Impide/ }).click();
  const detail = page.locator("li.problem", { hasText: "Una imagen no tiene descripción" });
  await expect(detail.getByText("Cómo se arregla.")).toBeVisible();
  await detail.screenshot({ path: join(IMG, "03-detalle-incidencia.png") });

  // 4. Comparación de dos revisiones de la misma página.
  const analysisUrl = page.url();
  await page.goto("/#/historial");
  await expect(page.getByRole("heading", { level: 1, name: "Revisiones" })).toBeVisible();
  await page
    .getByRole("button", { name: /Repetir revisión de/ })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Hay 2 cosas que impiden usar esta web" }),
  ).toBeVisible({ timeout: 60_000 });
  await page.goto("/#/historial");
  // El historial va del más reciente al más antiguo: la base es la antigua y la comparada, la reciente.
  await page.getByLabel("Primera revisión (la más antigua)").selectOption({ index: 2 });
  await page.getByLabel("Segunda revisión (la más reciente)").selectOption({ index: 1 });
  await page.getByRole("button", { name: "Comparar", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Qué ha cambiado" })).toBeVisible();
  await page.screenshot({ path: join(IMG, "04-comparacion.png"), fullPage: true });

  // 5. Informe HTML: se pide a la API y se muestra en la página, sin descargarlo.
  // La dirección puede llevar los filtros detrás del identificador (?gravedad=…).
  const id = new URL(analysisUrl).hash.split("?")[0]?.split("/").pop() ?? "";
  const report = await page.request.get(`/api/analyses/${id}/report?format=html&images=1`);
  expect(report.ok()).toBeTruthy();
  await page.setContent(await report.text());
  await expect(page.locator("figure a.pin").first()).toBeVisible();
  await page.screenshot({ path: join(IMG, "05-informe-html.png"), fullPage: true });

  // Vídeo del flujo para el GIF (scripts/make-gif.mjs).
  const video = page.video();
  await context.close();
  if (video !== null) {
    await video.saveAs(join(VIDEO_DIR, "flujo.webm"));
  }
});
