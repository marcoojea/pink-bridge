import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const IMAGE_PROBLEM = "Una imagen no tiene descripción";
const RESULTS_TITLE = "Hay 2 cosas que impiden usar esta web";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectNoAxeViolations(page: Page): Promise<void> {
  // Auditar en reposo: una animación de entrada en curso mezcla colores y falsea el contraste.
  await page.waitForFunction("document.getAnimations().every((a) => a.playState !== 'running')");
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(results.violations).toEqual([]);
}

async function runDemo(page: Page): Promise<void> {
  await page.goto("/#/");
  await page.getByRole("button", { name: "Ver un ejemplo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: RESULTS_TITLE })).toBeVisible({
    timeout: 60_000,
  });
}

/** El problema en la lista: su botón y, dentro, el detalle que abre. */
function problem(page: Page, title: string): Locator {
  return page.locator("li.problem").filter({ has: page.getByRole("heading", { name: title }) });
}

async function openProblem(page: Page, title: string): Promise<Locator> {
  const item = problem(page, title);
  const button = item.getByRole("button", { name: title });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  return item;
}

async function openMoreOptions(page: Page, name = "Más opciones"): Promise<void> {
  await page.locator("summary", { hasText: name }).click();
}

test("el formulario valida la dirección y enfoca el campo con un mensaje asociado", async ({
  page,
}) => {
  await page.goto("/#/");
  await page.getByRole("button", { name: "Revisar" }).click();

  const input = page.getByLabel("Dirección de tu web");
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.getByText("Escribe la dirección de la página que quieres revisar."),
  ).toBeVisible();

  await input.fill("ftp://ejemplo.com");
  await page.getByRole("button", { name: "Revisar" }).click();
  await expect(
    page.getByText(
      "Solo se pueden revisar páginas web. La dirección debe empezar por https:// o http://",
    ),
  ).toBeVisible();
});

test("el enlace de salto aparece con el teclado y lleva al contenido", async ({ page }) => {
  await page.goto("/#/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("#contenido")).toBeFocused();
  // Saltar no es navegar: la página y su contenido siguen siendo los mismos.
  await expect(
    page.getByRole("heading", { level: 1, name: "¿Puede usar tu web todo el mundo?" }),
  ).toBeVisible();
});

test("cada vista tiene su título y recibe el foco al navegar, pero no en la primera carga", async ({
  page,
}) => {
  await page.goto("/#/");
  await expect(page).toHaveTitle("¿Puede usar tu web todo el mundo? · Pink Bridge");
  await expect(page.locator("body")).toBeFocused();

  await page.getByRole("link", { name: "Revisiones" }).click();
  await expect(page).toHaveTitle("Revisiones · Pink Bridge");
  await page.getByRole("link", { name: "Nueva revisión", exact: true }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "¿Puede usar tu web todo el mundo?" }),
  ).toBeFocused();
});

test("una URL que resuelve a loopback se bloquea y se informa como fallo, no como ausencia de incidencias", async ({
  page,
}) => {
  await page.goto("/#/");
  await page.getByLabel("Dirección de tu web").fill("http://127.0.0.1/");
  await page.getByRole("button", { name: "Revisar" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "No se pudo terminar la revisión" }),
  ).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByRole("alert")).toHaveText("El destino no está permitido.");
  await expect(page.getByText(/no se ha podido comprobar/)).toBeVisible();
});

test("la demostración muestra progreso, resultados filtrables y detalle", async ({ page }) => {
  await page.goto("/#/");
  await page.getByRole("button", { name: "Ver un ejemplo" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Estamos revisando la página" }),
  ).toBeFocused();
  await expect(page.getByRole("heading", { level: 1, name: RESULTS_TITLE })).toBeVisible({
    timeout: 60_000,
  });

  // Un problema por tarjeta, aunque aparezca en varios tamaños de pantalla.
  const problems = page.locator("li.problem");
  await expect(problems).toHaveCount(5);
  await expect(problems.first()).toContainText("Impide usarla");

  await openMoreOptions(page);
  await page.getByLabel("Gravedad").selectOption("critical");
  await expect(page.getByText("Mostrando 2 de 5 problemas.")).toBeVisible();
  await expect(problems).toHaveCount(2);
  await page.getByLabel("Gravedad").selectOption("");
  await expect(problems).toHaveCount(5);

  await page.getByLabel("Tipo de problema").selectOption("needs_review");
  await expect(page.getByText("No hay problemas que coincidan con estos filtros.")).toBeVisible();
  await page.getByRole("button", { name: "Quitar filtros" }).click();
  await expect(problems).toHaveCount(5);

  const detail = await openProblem(page, IMAGE_PROBLEM);
  await expect(detail.getByText("Cómo se arregla.")).toBeVisible();
  await detail.getByText("Detalles para quien programa").click();
  await expect(detail.getByText("Norma WCAG relacionada")).toBeVisible();
  await expect(detail.getByText(/WCAG 1\.1\.1/)).toBeVisible();
});

test("los números de la captura y la lista abren el mismo problema", async ({ page }) => {
  await runDemo(page);
  const button = problem(page, IMAGE_PROBLEM).getByRole("button", { name: IMAGE_PROBLEM });
  await expect(button).toHaveAttribute("aria-expanded", "false");

  await page.getByRole("button", { name: new RegExp(`^\\d+: ${IMAGE_PROBLEM}`) }).click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(button).toBeInViewport();
});

test("el recorte ampliado guarda la proporción exacta para no desviar la imagen", async ({
  page,
}) => {
  await runDemo(page);
  const detail = await openProblem(page, IMAGE_PROBLEM);
  const crop = detail.getByRole("img", { name: /^Detalle de la captura/ });
  await expect(crop).toBeVisible();

  // La imagen se coloca en porcentajes del hueco: si le falta 1 px de alto, en una página larga
  // el recorte se desvía decenas de píxeles.
  const missing = await page.evaluate(`(() => {
    const element = document.querySelector(".crop");
    const style = getComputedStyle(element);
    const [width, height] = style.aspectRatio.split("/").map(Number);
    const outer = element.getBoundingClientRect();
    const borders = (...sides) =>
      sides.reduce((sum, side) => sum + parseFloat(style["border" + side + "Width"]), 0);
    const innerWidth = outer.width - borders("Left", "Right");
    const innerHeight = outer.height - borders("Top", "Bottom");
    return Math.abs((innerWidth * height) / width - innerHeight);
  })()`);
  expect(missing).toBeLessThan(0.1);
});

test("los resultados avisan de que la revisión manual no está aprobada", async ({ page }) => {
  await runDemo(page);
  await expect(page.getByText(/Pink Bridge ayuda a encontrar problemas/)).toBeVisible();
  await expect(page.getByText(/certifica que la página cumpla WCAG/)).toBeVisible();
});

test("el histórico conserva los análisis y repetir uno crea otro nuevo", async ({ page }) => {
  await runDemo(page);
  const firstUrl = page.url();

  await page.getByRole("link", { name: "Revisiones", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Revisiones" })).toBeFocused();
  await expect(page).toHaveTitle("Revisiones · Pink Bridge");
  await expect(
    page.getByRole("link", { name: "https://demo.pinkbridge.test/" }).first(),
  ).toBeVisible();

  await page
    .getByRole("button", { name: "Repetir revisión de https://demo.pinkbridge.test/" })
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1, name: RESULTS_TITLE })).toBeVisible({
    timeout: 60_000,
  });
  expect(page.url()).not.toBe(firstUrl);
});

test("la API devuelve errores estructurados a través del proxy de desarrollo", async ({
  request,
}) => {
  const response = await request.get("/api/no-existe");
  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual({
    error: { code: "not_found", message: "Recurso no encontrado." },
  });
});

test("la portada, el histórico y un resultado no tienen incidencias axe en WCAG 2.2 AA", async ({
  page,
}) => {
  await page.goto("/#/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoAxeViolations(page);

  await page.goto("/#/historial");
  await expect(page.getByRole("heading", { level: 1, name: "Revisiones" })).toBeVisible();
  await expectNoAxeViolations(page);

  await runDemo(page);
  await expectNoAxeViolations(page);
});

test("una ruta desconocida muestra una página de no encontrada accesible", async ({ page }) => {
  await page.goto("/#/no-existe");
  await expect(
    page.getByRole("heading", { level: 1, name: "No encontramos esta página" }),
  ).toBeVisible();
  await expectNoAxeViolations(page);
});

test("revisar una incidencia guarda la nota y dos ejecuciones se comparan desde el histórico", async ({
  page,
}) => {
  await runDemo(page);
  await openMoreOptions(page);
  await expect(page.getByRole("link", { name: "Datos completos (JSON)" })).toHaveAttribute(
    "download",
    /^datos-.+\.json$/,
  );

  const detail = await openProblem(page, IMAGE_PROBLEM);
  await detail.getByText("Apuntar mi seguimiento").click();
  await detail.getByLabel("¿En qué punto estás?").selectOption("reviewed");
  await detail.getByLabel("Nota (opcional)").fill("Revisada en QA");
  await detail.getByRole("button", { name: "Guardar mi seguimiento" }).click();
  await expect(detail.getByRole("status")).toHaveText("Tu seguimiento está guardado.");
  await detail.getByText("Detalles para quien programa").click();
  await expect(detail.getByText("Tu revisión: Revisado")).toBeVisible();

  await runDemo(page);
  await page.goto("/#/historial");
  const baseSelect = page.getByLabel("Primera revisión (la más antigua)");
  await baseSelect.selectOption({ index: 1 });
  const baseValue = await baseSelect.inputValue();

  // El destino debe ser un análisis distinto de la base: se elige por valor, no por posición.
  const targetSelect = page.getByLabel("Segunda revisión (la más reciente)");
  const optionLocators = await targetSelect.locator("option").all();
  const values = await Promise.all(optionLocators.map((option) => option.getAttribute("value")));
  const targetValue = values.find(
    (value): value is string => value !== null && value !== "" && value !== baseValue,
  );
  expect(targetValue).toBeDefined();
  await targetSelect.selectOption(targetValue ?? "");
  await page.getByRole("button", { name: "Comparar", exact: true }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Qué ha cambiado" })).toBeVisible();
  await expect(page.getByText("Mismo problema, misma parte de la página").first()).toBeVisible();
  await expectNoAxeViolations(page);
});

async function expectNoHorizontalScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate<number>(
    "document.documentElement.scrollWidth - document.documentElement.clientWidth",
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("sin desplazamiento horizontal a 320 px en portada y resultados", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/#/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoHorizontalScroll(page);

  await runDemo(page);
  await expectNoHorizontalScroll(page);
});

test("el formulario de revisión se recorre completo con teclado", async ({ page }) => {
  await runDemo(page);
  const detail = problem(page, IMAGE_PROBLEM);
  const button = detail.getByRole("button", { name: IMAGE_PROBLEM });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(button).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(detail.getByText("Detalles para quien programa")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(detail.getByText("Apuntar mi seguimiento")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(detail.getByLabel("¿En qué punto estás?")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");
  await expect(detail.getByLabel("Nota (opcional)")).toBeFocused();
  await page.keyboard.type("Revisado con teclado");
  // Escape en la nota no cierra el problema: se perdería lo escrito.
  await page.keyboard.press("Escape");
  await expect(detail.getByLabel("Nota (opcional)")).toHaveValue("Revisado con teclado");
  await expect(detail.getByLabel("Nota (opcional)")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(detail.getByRole("button", { name: "Guardar mi seguimiento" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(detail.getByRole("status")).toHaveText("Tu seguimiento está guardado.");
  await expect(detail.getByRole("button", { name: "Guardar mi seguimiento" })).toBeFocused();

  // Escape cierra el detalle y devuelve el foco al botón que lo abrió.
  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(detail.getByText("Cómo se arregla.")).toBeHidden();
  await expect(button).toBeFocused();
});

test("el recorrido de sitio muestra el resumen con páginas auditadas", async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto("/#/");
  await page.getByLabel("Revisar también otras páginas").check();
  await page.getByRole("button", { name: "Ver un ejemplo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /impiden? usar esta web/ })).toBeVisible(
    {
      timeout: 220_000,
    },
  );
  await openMoreOptions(page);
  await expect(page.getByText("Problemas automáticos", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Instrucciones para un asistente de programación (Markdown)" }),
  ).toBeVisible();
});

test("copiar las instrucciones para el asistente confirma la copia", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await runDemo(page);
  await openMoreOptions(page);
  await page.getByRole("button", { name: "Copiar instrucciones para el asistente" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Instrucciones copiadas" }),
  ).toBeVisible();
});

test("los filtros de problemas se conservan al recargar la página", async ({ page }) => {
  await runDemo(page);
  await openMoreOptions(page);
  await page.getByLabel("Gravedad").selectOption("critical");
  await expect(page).toHaveURL(/gravedad=critical/);
  await page.reload();
  await expect(page.getByText("Mostrando 2 de 5 problemas.")).toBeVisible();
  await openMoreOptions(page);
  await expect(page.getByLabel("Gravedad")).toHaveValue("critical");
});

test("en inglés, el recorrido completo y los informes salen en inglés y sin errores de axe", async ({
  page,
}) => {
  const ENGLISH_TITLE = "2 things stop people from using this site";
  await page.goto("/#/");
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expectNoAxeViolations(page);

  await page.getByRole("button", { name: "See an example" }).click();
  await expect(page.getByRole("heading", { level: 1, name: ENGLISH_TITLE })).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.locator("li.problem")).toHaveCount(5);
  await openProblem(page, "An image has no description");
  await expect(
    page.getByText("People who can’t see the image don’t know what it shows."),
  ).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole("button", { name: "Share report" }).click();
  const href = await page.getByRole("link", { name: "Download report" }).getAttribute("href");
  const report = await page.request.get(href ?? "");
  expect(await report.text()).toContain('<html lang="en">');

  // La elección se recuerda al volver a abrir la herramienta.
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: ENGLISH_TITLE })).toBeVisible();
});

test("los resultados con un detalle abierto pasan axe en claro, oscuro y a 320 px", async ({
  page,
}) => {
  await runDemo(page);
  const detail = await openProblem(page, IMAGE_PROBLEM);
  await expect(detail.getByText("Cómo se arregla.")).toBeInViewport();
  // Con todo desplegado: detalle técnico, seguimiento, compartir y más opciones.
  await detail.getByText("Detalles para quien programa").click();
  await detail.getByText("Apuntar mi seguimiento").click();
  await openMoreOptions(page);
  await page.getByRole("button", { name: "Compartir informe" }).click();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expectNoAxeViolations(page);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoAxeViolations(page);
  await expectNoHorizontalScroll(page);
});

test("el camino del teclado se ve sobre la captura y pasa axe en claro, oscuro y a 320 px", async ({
  page,
}) => {
  await runDemo(page);
  const toggle = page.getByRole("button", { name: "Ver el recorrido con el teclado" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/El tabulador para en \d+ sitios/)).toBeVisible();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expectNoAxeViolations(page);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoAxeViolations(page);
  await expectNoHorizontalScroll(page);
});

test("el informe descargable pasa axe en claro, oscuro y a 320 px, y numera como la web", async ({
  page,
}) => {
  await runDemo(page);
  const id = new URL(page.url()).hash.split("/").pop() ?? "";
  const url = `/api/analyses/${id}/report?format=html&images=1`;
  const report = await page.request.get(url);
  const policy = report.headers()["content-security-policy"] ?? "";
  expect(policy).toContain("default-src 'none'");

  // La API lo sirve para descargar: aquí se abre en la pestaña con su misma política de contenido.
  const body = await report.text();
  await page.route("**/informe.html", (route) =>
    route.fulfill({
      body,
      contentType: "text/html; charset=utf-8",
      headers: { "content-security-policy": policy },
    }),
  );
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  await page.goto("/informe.html");
  await expect(page.getByRole("heading", { level: 1, name: RESULTS_TITLE })).toBeVisible();

  // Cada número de la captura lleva al problema que tiene ese mismo número en la lista.
  const pins = page.locator("figure a.pin");
  expect(await pins.count()).toBeGreaterThan(1);
  for (const pin of await pins.all()) {
    const target = page.locator((await pin.getAttribute("href")) ?? "");
    await expect(target.locator(".number")).toHaveText((await pin.textContent()) ?? "");
  }

  await expectNoHorizontalScroll(page);
  for (const summary of await page.locator("summary").all()) await summary.click();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expectNoAxeViolations(page);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoAxeViolations(page);
  await expectNoHorizontalScroll(page);
  expect(consoleErrors).toEqual([]);
});

test("la revisión con WCAG se guarda, sale en el informe y pasa axe en claro, oscuro y a 320 px", async ({
  page,
}) => {
  await runDemo(page);
  await page.getByRole("button", { name: "Comprobar el siguiente" }).click();
  const criterion = page.locator("details.criterion").filter({ hasText: "1.2.1" });
  await expect(criterion.locator("summary")).toBeFocused();
  await criterion.getByLabel("Resultado").selectOption("not_applicable");
  await criterion.getByLabel("Nota (opcional)").fill("La página no tiene audio ni vídeo.");
  await criterion.getByRole("button", { name: "Guardar resultado" }).click();
  await expect(criterion.getByText("Resultado guardado.")).toBeVisible();

  await page.reload();
  await expect(page.getByText("No aplica: 1")).toBeVisible();

  // Un fallo encontrado por la revisión automática lleva al problema.
  await page.locator(".criteria > details").first().locator("> summary").click();
  const failed = page.locator("details.criterion").filter({ hasText: "1.1.1" });
  await failed.locator("summary").click();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await expectNoAxeViolations(page);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await expectNoAxeViolations(page);
  await expectNoHorizontalScroll(page);
  await failed.getByRole("button", { name: /Una imagen no tiene descripción/ }).click();
  await expect(
    page.getByText("Quien no puede ver la imagen no sabe qué hay en ella."),
  ).toBeInViewport();

  await page.getByRole("button", { name: "Compartir informe" }).click();
  const href = await page.getByRole("link", { name: "Descargar informe" }).getAttribute("href");
  const report = await page.request.get(href ?? "");
  await page.setContent(await report.text());
  await expect(page.getByText("La página no tiene audio ni vídeo.")).toBeVisible();
  await expect(page.locator(".criteria > li")).toHaveCount(55);
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);
});
