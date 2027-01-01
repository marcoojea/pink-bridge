import type { Page } from "playwright";
import type { Box, KeyboardPath } from "@pink-bridge/shared";
import type { KeyboardWalk } from "./keyboard.js";
import {
  MAX_NODES_PER_FINDING,
  type RawAxeNode,
  type RawAxeResults,
  type RawAxeRule,
} from "./normalize.js";

/** Alto máximo de la captura: una página muy larga no puede llenar el disco. */
export const MAX_CAPTURE_HEIGHT = 6_000;

/** Tope de tiempo de toda la captura. Si no llega, la auditoría sigue sin imagen. */
export const CAPTURE_MS = 10_000;

/** Espera máxima a las imágenes que empiezan a cargar al bajar por la página. */
const IMAGES_MS = 2_500;

const JPEG_QUALITY = 72;
const MASK_COLOR = "#c9c9cf";

/**
 * Campos que pueden llevar datos de una persona. Un campo vacío con texto de ejemplo no se tapa
 * (`:placeholder-shown`); ante la duda, se tapa.
 */
const PRIVATE_FIELDS = [
  "input:not([type=button], [type=submit], [type=reset], [type=checkbox], [type=radio], [type=image], [type=range], [type=color], :placeholder-shown)",
  "textarea:not(:placeholder-shown)",
  "select",
  "[contenteditable]:not([contenteditable=false])",
].join(", ");

export interface PageCapture {
  /** Tamaño en px CSS. */
  readonly width: number;
  readonly height: number;
  /** Imagen JPEG. */
  readonly data: Buffer;
  /** Camino del tabulador, si se recorrió la página con el teclado. */
  readonly keyboard?: KeyboardPath;
}

export interface CaptureResult {
  readonly capture: PageCapture;
  /** Resultados de axe con la posición de cada elemento que se ve en la captura. */
  readonly raw: RawAxeResults;
}

/** Baja por la página para que carguen las imágenes perezosas y vuelve arriba. */
const LOAD_LAZY_CONTENT = `(async () => {
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const end = Math.min(document.documentElement.scrollHeight, ${String(MAX_CAPTURE_HEIGHT)});
  for (let y = 0; y < end; y += window.innerHeight) {
    window.scrollTo({ top: y, behavior: "instant" });
    await pause(60);
  }
  const pending = [...document.images].filter(
    (image) => !image.complete && image.getBoundingClientRect().top + window.scrollY < end,
  );
  await Promise.race([
    pause(${String(IMAGES_MS)}),
    Promise.all(
      pending.map(
        (image) =>
          new Promise((resolve) => {
            image.addEventListener("load", resolve, { once: true });
            image.addEventListener("error", resolve, { once: true });
          }),
      ),
    ),
  ]);
  window.scrollTo({ top: 0, behavior: "instant" });
  await pause(120);
})()`;

/**
 * Quita lo que flota sobre la página (avisos de cookies, chats, ventanas y sus fondos). No pulsa
 * nada ni responde al aviso. Se quedan los fondos, las cabeceras de arriba y lo que contiene la
 * propia página. Con `display: none` sus problemas siguen en la lista, sin recuadro.
 */
const HIDE_OVERLAYS = `(() => {
  const visit = (root) => {
    for (const element of root.querySelectorAll("*")) {
      if (element.shadowRoot) visit(element.shadowRoot);
      if (element === document.body) continue;
      const style = getComputedStyle(element);
      if (style.position !== "fixed" || Number(style.zIndex) < 0) continue;
      const cookieNotice =
        /cookie/i.test(element.textContent) &&
        !element.closest("header, nav") &&
        !element.querySelector("header, nav");
      if (!cookieNotice && element.getBoundingClientRect().bottom <= window.innerHeight / 4) continue;
      if (element.querySelector("main, [role=main], h1")) continue;
      element.style.setProperty("display", "none", "important");
    }
  };
  visit(document);
})()`;

/** Deja cada animación como saldrá en la imagen, para medir los elementos en su sitio definitivo. */
const SETTLE_ANIMATIONS = `document.getAnimations().forEach((animation) => {
  try {
    animation.finish();
  } catch {
    // Las infinitas no se pueden terminar.
    animation.cancel();
  }
})`;

const DOCUMENT_HEIGHT = `Math.max(
  document.documentElement.scrollHeight,
  document.body ? document.body.scrollHeight : 0,
)`;

/** Ruta de selectores hasta el elemento, atravesando shadow DOM. Los iframes no se localizan. */
function selectorPath(node: RawAxeNode): readonly string[] | null {
  const [first, ...rest] = node.target;
  if (first === undefined || rest.length > 0) {
    return null;
  }
  return typeof first === "string" ? [first] : first;
}

function measureScript(paths: readonly (readonly string[] | null)[]): string {
  return `(${JSON.stringify(paths)}).map((path) => {
    if (path === null) return null;
    try {
      let scope = document;
      let element = null;
      for (const selector of path) {
        element = scope ? scope.querySelector(selector) : null;
        if (!element) return null;
        scope = element.shadowRoot;
      }
      // Un problema de toda la página (idioma, título) no está en ningún sitio concreto.
      if (element === document.documentElement || element === document.body) return null;
      const rect = element.getBoundingClientRect();
      return [rect.left + window.scrollX, rect.top + window.scrollY, rect.width, rect.height];
    } catch {
      return null;
    }
  })`;
}

/** Caja recortada a lo que se ve en la captura. Los datos vienen de la página: no se dan por buenos. */
export function toVisibleBox(
  value: unknown,
  size: { readonly width: number; readonly height: number },
): Box | null {
  if (
    !Array.isArray(value) ||
    value.length !== 4 ||
    !value.every((part) => Number.isFinite(part))
  ) {
    return null;
  }
  const [left, top, width, height] = value as [number, number, number, number];
  const x = Math.max(0, Math.floor(left));
  const y = Math.max(0, Math.floor(top));
  const right = Math.min(size.width, Math.ceil(left + width));
  const bottom = Math.min(size.height, Math.ceil(top + height));
  // Un elemento de 1 px suele ser texto solo para lectores de pantalla: no hay nada que señalar.
  if (right - x < 2 || bottom - y < 2) {
    return null;
  }
  return { x, y, width: right - x, height: bottom - y };
}

function visibleNodes(rules: readonly RawAxeRule[]): RawAxeNode[] {
  return rules.flatMap((rule) => rule.nodes.slice(0, MAX_NODES_PER_FINDING));
}

function withBoxes(
  rules: readonly RawAxeRule[],
  boxes: ReadonlyMap<RawAxeNode, Box>,
): RawAxeRule[] {
  return rules.map((rule) => ({
    ...rule,
    nodes: rule.nodes.map((node) => {
      const box = boxes.get(node);
      return box === undefined ? node : { ...node, box };
    }),
  }));
}

async function capture(
  page: Page,
  raw: RawAxeResults,
  walk: KeyboardWalk | null,
): Promise<CaptureResult> {
  await page.evaluate(LOAD_LAZY_CONTENT);
  await page.evaluate(HIDE_OVERLAYS);
  await page.evaluate(SETTLE_ANIMATIONS);

  const viewport = page.viewportSize() ?? { width: 1280, height: 800 };
  const documentHeight = Number(await page.evaluate(DOCUMENT_HEIGHT));
  const size = {
    width: viewport.width,
    height: Math.min(
      MAX_CAPTURE_HEIGHT,
      Number.isFinite(documentHeight) ? Math.max(viewport.height, Math.ceil(documentHeight)) : 0,
    ),
  };

  const nodes = visibleNodes([...raw.violations, ...raw.incomplete]);
  const measured: unknown = await page.evaluate(measureScript(nodes.map(selectorPath)));
  const boxes = new Map<RawAxeNode, Box>();
  nodes.forEach((node, index) => {
    const box = toVisibleBox(Array.isArray(measured) ? measured[index] : null, size);
    if (box !== null) {
      boxes.set(node, box);
    }
  });

  const keyboard = await walk?.measure((value) => toVisibleBox(value, size)).catch(() => undefined);

  const data = await page.screenshot({
    type: "jpeg",
    quality: JPEG_QUALITY,
    scale: "css",
    fullPage: true,
    clip: { x: 0, y: 0, ...size },
    animations: "disabled",
    // Un marco sin dirección aún no ha cargado: no hay nada que tapar y buscar en él no termina.
    mask: page
      .frames()
      .filter((frame) => frame.url() !== "")
      .map((frame) => frame.locator(PRIVATE_FIELDS)),
    maskColor: MASK_COLOR,
    timeout: CAPTURE_MS,
  });

  return {
    capture: { ...size, data, ...(keyboard !== undefined ? { keyboard } : {}) },
    raw: {
      ...raw,
      violations: withBoxes(raw.violations, boxes),
      incomplete: withBoxes(raw.incomplete, boxes),
    },
  };
}

/**
 * Fotografía la página ya auditada y anota dónde está cada problema. Es una ayuda visual:
 * si falla o tarda demasiado devuelve null y la auditoría sigue siendo válida.
 */
export async function capturePage(
  page: Page,
  raw: RawAxeResults,
  budgetMs: number,
  walk: KeyboardWalk | null = null,
): Promise<CaptureResult | null> {
  if (budgetMs <= 0) {
    return null;
  }
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      resolve(null);
    }, budgetMs);
  });
  try {
    return await Promise.race([capture(page, raw, walk).catch(() => null), timeout]);
  } finally {
    clearTimeout(timer);
  }
}
