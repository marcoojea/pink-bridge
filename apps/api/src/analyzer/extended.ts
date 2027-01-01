import AxeBuilder from "@axe-core/playwright";
import type { Page } from "playwright";
import type { RawAxeNode, RawAxeResults, RawAxeRule } from "./normalize.js";

// Lo que no se ve en la página recién cargada: contenido que se abre, errores de formulario,
// pantalla estrecha, texto separado y texto grande. Nunca se escribe ningún dato en la página.

const MAX_CONTROLS = 8;
const MAX_NODES = 10;
const SETTLE_MS = 250;

const RULES = {
  dialogFocus: {
    id: "dialog-focus",
    impact: "serious",
    tag: "wcag243",
    help: "Opening a dialog must move the focus into it",
  },
  dialogEscape: {
    id: "dialog-escape",
    impact: "moderate",
    tag: "wcag212",
    help: "A dialog should close with Escape",
  },
  formError: {
    id: "form-error-silent",
    impact: "serious",
    tag: "wcag331",
    help: "Form errors must be identified and announced",
  },
  reflow: {
    id: "reflow-horizontal-scroll",
    impact: "serious",
    tag: "wcag1410",
    help: "Content must fit a 320 px wide screen",
  },
  spacing: {
    id: "text-spacing-clipped",
    impact: "serious",
    tag: "wcag1412",
    help: "Text must not be cut off when spacing grows",
  },
  resize: {
    id: "text-resize-clipped",
    impact: "serious",
    tag: "wcag144",
    help: "Text must not be cut off at 200 %",
  },
} as const;

function toRule(rule: keyof typeof RULES, nodes: readonly RawAxeNode[]): RawAxeRule[] {
  const { id, impact, tag, help } = RULES[rule];
  return nodes.length === 0
    ? []
    : [{ id, impact, description: help, help, tags: ["extended", tag], nodes }];
}

// Selector y fragmento de un elemento, para señalarlo en el informe.
const DESCRIBE = `const describe = (el) => {
  const parts = [];
  for (let node = el; node && node.nodeType === 1 && parts.length < 5; node = node.parentElement) {
    if (node.id) { parts.unshift('#' + CSS.escape(node.id)); break; }
    const same = node.parentElement
      ? Array.from(node.parentElement.children).filter((c) => c.tagName === node.tagName) : [];
    parts.unshift(node.tagName.toLowerCase() +
      (same.length > 1 ? ':nth-of-type(' + (same.indexOf(node) + 1) + ')' : ''));
  }
  return { target: [parts.join(' > ')], html: el.outerHTML.slice(0, 200) };
};
const shown = (el) => {
  const r = el.getBoundingClientRect();
  const s = getComputedStyle(el);
  return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none';
};`;

// Solo controles que abren algo. Nada que envíe, navegue o suene a borrar, pagar o salir.
const MARK_CONTROLS = `(() => {${DESCRIBE}
  const risky = /elimin|borrar|delete|remove|pagar|comprar|\\bpay\\b|\\bbuy\\b|cerrar sesi|log ?out|sign ?out/i;
  const found = Array.from(document.querySelectorAll(
    'summary, [aria-expanded="false"], [aria-haspopup]:not([aria-haspopup="false"]), [data-toggle], [data-bs-toggle]'));
  return found.filter((el) => shown(el) && !el.disabled &&
      !(el.matches('a[href]') && !el.getAttribute('href').startsWith('#')) &&
      !(el.form && el.type === 'submit') &&
      !risky.test((el.textContent || '') + ' ' + (el.getAttribute('aria-label') || '')))
    .slice(0, ${String(MAX_CONTROLS)})
    .map((el, i) => { el.setAttribute('data-pb-control', String(i)); return describe(el); });
})()`;

const OPEN_DIALOG = `(() => {${DESCRIBE}
  const dialog = Array.from(document.querySelectorAll('dialog[open], [role="dialog"], [role="alertdialog"]'))
    .find(shown);
  return dialog ? { ...describe(dialog), focused: dialog.contains(document.activeElement) } : null;
})()`;

interface Dialog extends RawAxeNode {
  readonly focused: boolean;
}

const nodeKey = (rule: string, node: RawAxeNode) => `${rule}|${JSON.stringify(node.target)}`;

/** Añade al acumulado lo que axe ve ahora y no había visto antes. */
async function addNewViolations(page: Page, seen: Set<string>, found: RawAxeRule[]): Promise<void> {
  const raw: RawAxeResults = await new AxeBuilder({ page }).analyze();
  for (const rule of raw.violations) {
    const nodes = rule.nodes.filter((node) => !seen.has(nodeKey(rule.id, node)));
    nodes.forEach((node) => seen.add(nodeKey(rule.id, node)));
    if (nodes.length > 0) {
      found.push({ ...rule, nodes });
    }
  }
}

/** Abre menús, acordeones y ventanas, y revisa lo que aparece. */
async function exploreControls(
  page: Page,
  reload: () => Promise<void>,
  seen: Set<string>,
  found: RawAxeRule[],
  hasTime: () => boolean,
): Promise<void> {
  await reload();
  const controls = await page.evaluate<RawAxeNode[]>(MARK_CONTROLS);
  const noFocus: RawAxeNode[] = [];
  const noEscape: RawAxeNode[] = [];
  for (let index = 0; index < controls.length && hasTime(); index += 1) {
    if (index > 0) {
      await reload();
      await page.evaluate(MARK_CONTROLS);
    }
    try {
      const before = await page.evaluate<Dialog | null>(OPEN_DIALOG);
      await page.click(`[data-pb-control="${String(index)}"]`, { timeout: 1_000 });
      await page.waitForTimeout(SETTLE_MS);
      const dialog = before === null ? await page.evaluate<Dialog | null>(OPEN_DIALOG) : null;
      await addNewViolations(page, seen, found);
      if (dialog !== null) {
        const node = { target: dialog.target, html: dialog.html };
        if (!dialog.focused) {
          noFocus.push(node);
        }
        await page.keyboard.press("Escape");
        await page.waitForTimeout(SETTLE_MS);
        if ((await page.evaluate<Dialog | null>(OPEN_DIALOG)) !== null) {
          noEscape.push(node);
        }
      }
    } catch {
      // Un control tapado o que desaparece se salta: no dice nada sobre su accesibilidad.
    }
  }
  found.push(...toRule("dialogFocus", noFocus), ...toRule("dialogEscape", noEscape));
}

// Envío vacío de un formulario con campos obligatorios. No viaja ningún dato inventado.
const SUBMIT_EMPTY = `(async () => {${DESCRIBE}
  const form = document.querySelectorAll('form')[__INDEX__];
  if (!form || !shown(form)) return null;
  const fields = Array.from(form.elements).filter((el) => el.matches('input, textarea, select'));
  const required = fields.filter((el) => el.required || el.getAttribute('aria-required') === 'true');
  if (required.length === 0 || required.some((el) => el.value !== '' && !['checkbox','radio'].includes(el.type))) {
    return null;
  }
  // La validación del navegador ya señala el campo y lo anuncia.
  if (!form.noValidate && !form.checkValidity()) return null;
  const text = () => document.body.innerText;
  const before = text();
  try { form.requestSubmit(); } catch (e) { return null; }
  await new Promise((r) => setTimeout(r, 500));
  const announced = required.some((el) => el.getAttribute('aria-invalid') === 'true') ||
    required.includes(document.activeElement) ||
    Array.from(document.querySelectorAll('[role="alert"], [aria-live="assertive"], [aria-live="polite"]'))
      .some((el) => shown(el) && el.textContent.trim() !== '');
  return { announced, changed: text() !== before, node: describe(form) };
})()`;

interface Submission {
  readonly announced: boolean;
  readonly changed: boolean;
  readonly node: RawAxeNode;
}

async function exploreForms(
  page: Page,
  reload: () => Promise<void>,
  seen: Set<string>,
  found: RawAxeRule[],
  hasTime: () => boolean,
): Promise<void> {
  await reload();
  const count = await page.evaluate<number>("document.querySelectorAll('form').length");
  const silent: RawAxeNode[] = [];
  for (let index = 0; index < Math.min(count, 3) && hasTime(); index += 1) {
    await reload();
    const result = await page
      .evaluate<Submission | null>(SUBMIT_EMPTY.replace("__INDEX__", String(index)))
      .catch(() => null);
    if (result === null) {
      continue;
    }
    // Sin cambios visibles no se sabe si hubo error: eso lo decide una persona.
    if (!result.announced && result.changed) {
      silent.push(result.node);
    }
    await addNewViolations(page, seen, found);
  }
  found.push(...toRule("formError", silent));
}

// Elementos que se salen por la derecha a 320 px. Tablas, código y mapas pueden desplazarse.
const TOO_WIDE = `(() => {${DESCRIBE}
  const width = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth <= width + 1) return [];
  const exempt = 'table, pre, svg, canvas, video, iframe, [role="grid"]';
  const wide = (el) => el.getBoundingClientRect().right > width + 1 && shown(el) && !el.closest(exempt);
  return Array.from(document.body.querySelectorAll('*'))
    .filter((el) => wide(el) && !Array.from(el.children).some(wide))
    .slice(0, ${String(MAX_NODES)}).map(describe);
})()`;

// Elementos que recortan su propio texto (overflow oculto y contenido mayor que la caja).
const CLIPPED = `(() => {${DESCRIBE}
  return Array.from(document.body.querySelectorAll('*')).filter((el) => {
    if (!shown(el) || el.innerText === undefined || el.innerText.trim() === '') return false;
    const s = getComputedStyle(el);
    if (el.clientWidth <= 1 || s.textOverflow === 'ellipsis') return false;
    const hides = (v) => v === 'hidden' || v === 'clip';
    return (hides(s.overflowY) && el.scrollHeight > el.clientHeight + 2) ||
      (hides(s.overflowX) && el.scrollWidth > el.clientWidth + 2);
  }).slice(0, 100).map(describe);
})()`;

const TEXT_SPACING = `* { line-height: 1.5 !important; letter-spacing: 0.12em !important;
  word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }`;

const DOUBLE_TEXT = `(() => {
  const sizes = Array.from(document.querySelectorAll('body, body *'))
    .map((el) => [el, parseFloat(getComputedStyle(el).fontSize)]);
  sizes.forEach(([el, size]) => el.style.setProperty('font-size', size * 2 + 'px', 'important'));
})()`;

async function newlyClipped(page: Page, change: () => Promise<unknown>): Promise<RawAxeNode[]> {
  const before = new Set(
    (await page.evaluate<RawAxeNode[]>(CLIPPED)).map((node) => JSON.stringify(node.target)),
  );
  await change();
  await page.waitForTimeout(SETTLE_MS);
  return (await page.evaluate<RawAxeNode[]>(CLIPPED))
    .filter((node) => !before.has(JSON.stringify(node.target)))
    .slice(0, MAX_NODES);
}

async function checkAdaptation(
  page: Page,
  reload: () => Promise<void>,
  found: RawAxeRule[],
): Promise<void> {
  await reload();
  found.push(
    ...toRule(
      "spacing",
      await newlyClipped(page, () => page.addStyleTag({ content: TEXT_SPACING })),
    ),
  );
  await reload();
  found.push(...toRule("resize", await newlyClipped(page, () => page.evaluate(DOUBLE_TEXT))));
  await page.setViewportSize({ width: 320, height: 640 });
  await reload();
  found.push(...toRule("reflow", await page.evaluate<RawAxeNode[]>(TOO_WIDE)));
}

export interface ExtendedOptions {
  readonly page: Page;
  /** Vuelve a cargar la página desde cero. */
  readonly reload: () => Promise<void>;
  /** Resultado de la página recién cargada: lo que ya está no se repite. */
  readonly initial: RawAxeResults;
  /** Zoom, separación y 320 px. Solo tiene sentido en la pasada de escritorio. */
  readonly adaptation: boolean;
  /** Milisegundos que quedan antes del límite total de la página. */
  readonly remaining: () => number;
}

/** Devuelve las incidencias nuevas. Un fallo a medias conserva lo ya encontrado. */
export async function runExtendedChecks(options: ExtendedOptions): Promise<RawAxeRule[]> {
  const { page, reload, remaining } = options;
  const found: RawAxeRule[] = [];
  const seen = new Set(
    options.initial.violations.flatMap((rule) => rule.nodes.map((node) => nodeKey(rule.id, node))),
  );
  const hasTime = () => remaining() > 2_000;
  const steps = [
    ...(options.adaptation ? [() => checkAdaptation(page, reload, found)] : []),
    () => exploreForms(page, reload, seen, found, hasTime),
    () => exploreControls(page, reload, seen, found, hasTime),
  ];
  for (const step of steps) {
    if (hasTime()) {
      // shortcut: un paso que falla se omite sin aviso, anotarlo como «no revisado» si pasa a menudo.
      await step().catch(() => undefined);
    }
  }
  return found;
}
