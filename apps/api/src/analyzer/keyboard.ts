import type { JSHandle, Page } from "playwright";
import { z } from "zod";
import type { Box, KeyboardPath } from "@pink-bridge/shared";
import { MAX_NODES_PER_FINDING, type RawAxeNode, type RawAxeRule } from "./normalize.js";

/** Tope de tiempo de todo el recorrido. Si no llega al final, se dice; no se inventa el resto. */
export const WALK_MS = 12_000;

/** Parte del tope reservada para recoger los resultados cuando se acaba el tiempo. */
const WRAP_UP_MS = 2_000;

/** Paradas guardadas. Una página con más se da por no terminada. */
const MAX_STOPS = 100;

/** Pulsaciones seguidas dentro de un marco, un vídeo o un campo de fecha, que tienen paradas propias. */
const MAX_INNER_PRESSES = 30;

const nodeSchema = z.object({ target: z.array(z.string()).min(1), html: z.string() });
const stepSchema = z.object({
  status: z.enum(["new", "repeat", "inner", "end"]),
  index: z.number().int(),
  focus: z.enum(["visible", "compare", "compare-empty", "skip"]),
  jump: z.boolean(),
});
const unreachedSchema = z.array(nodeSchema.extend({ certain: z.boolean() }));

/** Veces que se compara un elemento vacío antes de dar su foco por visible. */
const EMPTY_ATTEMPTS = 3;

type Step = z.infer<typeof stepSchema>;

/** Funciones que viven en la página. Lo que devuelven viene de fuera: se valida siempre. */
interface Walker {
  start(): unknown;
  /** Deja la página sin foco y arriba del todo. */
  finish(): unknown;
  step(): unknown;
  /** Quedan elementos por visitar a los que el tabulador debería llegar. */
  pending(): unknown;
  inDialog(index: number): unknown;
  blur(): unknown;
  refocus(): unknown;
  describe(indexes: readonly number[]): unknown;
  unreached(): unknown;
  boxes(): unknown;
}

const WALKER = `(() => {
  const CONTROLS =
    "a[href], area[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=checkbox], [role=switch], [role=combobox], [role=textbox], [role=slider]";
  // Dentro de estos grupos se entra con el tabulador y se navega con las flechas.
  const ARROW_GROUPS =
    "[role=tablist], [role=menu], [role=menubar], [role=toolbar], [role=radiogroup], [role=listbox], [role=grid], [role=tree], [role=treegrid], [role=combobox]";
  const INNER_STOPS =
    "iframe, frame, object, embed, video, audio, input[type=date], input[type=time], input[type=datetime-local], input[type=month], input[type=week]";
  const TEXT_FIELDS =
    "textarea, input:not([type=button], [type=submit], [type=reset], [type=checkbox], [type=radio], [type=image], [type=range], [type=color], [type=file]), [contenteditable]:not([contenteditable=false])";

  const stops = [];
  let missed = [];
  let last = null;
  let lastRect = null;
  let origin = null;

  const active = () => {
    let element = document.activeElement;
    while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement;
    return element === document.body || element === document.documentElement ? null : element;
  };
  const parent = (element) => element.parentElement ?? element.getRootNode().host ?? null;
  const ancestor = (element, test) => {
    for (let node = element; node; node = parent(node)) if (test(node)) return node;
    return null;
  };
  const within = (inner, outer) => ancestor(inner, (node) => node === outer) !== null;
  const all = (root = document) =>
    [...root.querySelectorAll("*")].flatMap((element) =>
      element.shadowRoot ? [element, ...all(element.shadowRoot)] : [element],
    );
  const visible = (element) => {
    const rect = element.getBoundingClientRect();
    return (
      rect.width >= 2 &&
      rect.height >= 2 &&
      rect.right + window.scrollX > 0 &&
      rect.bottom + window.scrollY > 0 &&
      element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    );
  };
  const usable = (element) =>
    visible(element) &&
    !element.matches(":disabled, [aria-disabled=true]") &&
    !ancestor(element, (node) => node.inert || node.getAttribute("aria-hidden") === "true");
  const sameRadio = (element) =>
    element.type === "radio" && stops.some((stop) => stop.type === "radio" && stop.name === element.name);

  const selector = (element) => {
    const root = element.getRootNode();
    const parts = [];
    for (let node = element; node && node !== document.documentElement; node = node.parentElement) {
      const id = node.id && "#" + CSS.escape(node.id);
      if (id && root.querySelectorAll(id).length === 1) {
        parts.unshift(id);
        break;
      }
      const position = node.parentNode ? [...node.parentNode.children].indexOf(node) + 1 : 1;
      parts.unshift(node.localName + ":nth-child(" + position + ")");
    }
    const own = parts.join(" > ");
    return root.host ? [...selector(root.host), own] : [own];
  };
  const describe = (element) => {
    const html = element.outerHTML;
    return {
      target: selector(element),
      html: html.length > 300 ? element.cloneNode(false).outerHTML.slice(0, 2000) : html,
    };
  };

  const focusCheck = (element) => {
    if (element.matches(INNER_STOPS) || element.matches(TEXT_FIELDS)) return "skip";
    if (ancestor(element, (node) => node.getAttribute("aria-hidden") === "true")) return "skip";
    if (!visible(element)) {
      return [...element.querySelectorAll("*")].some(visible) ? "compare" : "compare-empty";
    }
    const style = getComputedStyle(element);
    const transparent = /^rgba\\(.*, 0\\)$/.test(style.outlineColor);
    if (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0 && !transparent) {
      return "visible";
    }
    // Tapado por otra cosa (un aviso de cookies): comparar imágenes no diría nada del foco.
    const rect = element.getBoundingClientRect();
    let top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    while (top?.shadowRoot?.elementFromPoint) {
      const deeper = top.shadowRoot.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      );
      if (!deeper || deeper === top) break;
      top = deeper;
    }
    return top && (within(top, element) || within(element, top)) ? "compare" : "skip";
  };

  /** Posición en la página, o null si no sirve para juzgar el orden. */
  const place = (element) => {
    if (!visible(element)) return null;
    if (ancestor(element, (node) => /fixed|sticky/.test(getComputedStyle(node).position))) return null;
    const rect = element.getBoundingClientRect();
    return {
      left: rect.left + window.scrollX,
      right: rect.right + window.scrollX,
      top: rect.top + window.scrollY,
      bottom: rect.bottom + window.scrollY,
    };
  };
  const jumpsBack = (from, to) => {
    if (!from || !to || getComputedStyle(document.documentElement).direction === "rtl") return false;
    if (to.bottom <= from.top) return to.left < from.right;
    const overlap = Math.min(from.bottom, to.bottom) - Math.max(from.top, to.top);
    const sameRow = overlap >= Math.min(from.bottom - from.top, to.bottom - to.top) / 2;
    return sameRow && to.right <= from.left;
  };

  return {
    start() {
      // Un elemento de paso al principio devuelve el punto de partida arriba del todo. Con
      // tabindex 1 y puesto hasta la primera pulsación, no se salta los que lo llevan positivo.
      origin = document.createElement("span");
      origin.tabIndex = 1;
      document.body.prepend(origin);
      origin.focus();
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    finish() {
      last?.blur();
      this.start();
      origin.remove();
    },
    step() {
      origin?.remove();
      const element = active();
      const previous = last;
      last = element;
      if (!element) return { status: "end", index: -1, focus: "skip", jump: false };
      const index = stops.indexOf(element);
      if (index >= 0) {
        const inner = element === previous && element.matches(INNER_STOPS);
        return { status: inner ? "inner" : "repeat", index, focus: "skip", jump: false };
      }
      stops.push(element);
      const rect = place(element);
      const jump = jumpsBack(lastRect, rect);
      lastRect = rect;
      return { status: "new", index: stops.length - 1, focus: focusCheck(element), jump };
    },
    pending() {
      return all().some(
        (element) =>
          element.tabIndex >= 0 &&
          (element.matches(CONTROLS) || element.hasAttribute("tabindex")) &&
          !stops.includes(element) &&
          !sameRadio(element) &&
          usable(element),
      );
    },
    inDialog(index) {
      const dialog = (node) =>
        node.matches("dialog:modal, [aria-modal=true], [role=dialog], [role=alertdialog]");
      return ancestor(stops[index], dialog) !== null;
    },
    blur() {
      last?.blur();
      return active() === null;
    },
    refocus() {
      last?.focus({ preventScroll: true });
    },
    describe(indexes) {
      return indexes.map((index) => describe(stops[index]));
    },
    unreached() {
      const reachedLinks = new Set(stops.map((stop) => stop.href).filter(Boolean));
      const inReach = (element) =>
        stops.some(
          (stop) => within(stop, element) || (stop.matches(CONTROLS) && within(element, stop)),
        );
      const found = [];
      for (const element of all()) {
        if (element === document.body || element === document.documentElement) continue;
        const control = element.matches(CONTROLS);
        const handler = element.hasAttribute("onclick");
        const pointer =
          !control &&
          !handler &&
          getComputedStyle(element).cursor === "pointer" &&
          !(parent(element) && getComputedStyle(parent(element)).cursor === "pointer");
        if (!control && !handler && !pointer) continue;
        if (!usable(element) || inReach(element) || sameRadio(element)) continue;
        if (reachedLinks.has(element.href)) continue;
        if (ancestor(element, (node) => node.matches("label") || node.matches(ARROW_GROUPS))) continue;
        if (found.some((other) => within(element, other.element))) continue;
        // Con tabindex="-1" puede ser a propósito: otro control hace lo mismo con el teclado.
        const certain = !pointer && element.tabIndex < 0 && !element.hasAttribute("tabindex");
        found.push({ element, certain });
      }
      missed = found.slice(0, 500);
      return missed.map(({ element, certain }) => ({ ...describe(element), certain }));
    },
    boxes() {
      const box = (element) => {
        if (!element.isConnected || !visible(element)) return null;
        const rect = element.getBoundingClientRect();
        return [rect.left + window.scrollX, rect.top + window.scrollY, rect.width, rect.height];
      };
      return { stops: stops.map(box), missed: missed.map(({ element }) => box(element)) };
    },
  };
})()`;

/** Recorrido ya hecho. Las posiciones se miden después, con la página como sale en la captura. */
export interface KeyboardWalk {
  readonly violations: readonly RawAxeRule[];
  readonly incomplete: readonly RawAxeRule[];
  /** Posición de cada parada y de cada elemento al que no se llega, sin validar. */
  measure(toBox: (value: unknown) => Box | null): Promise<KeyboardPath>;
}

const RULES = {
  trap: { id: "keyboard-trap", impact: "critical", tag: "wcag212", help: "Keyboard trap" },
  focus: {
    id: "keyboard-focus-visible",
    impact: "serious",
    tag: "wcag247",
    help: "Keyboard focus must be visible",
  },
  unreachable: {
    id: "keyboard-unreachable",
    impact: "critical",
    tag: "wcag211",
    help: "Controls must be reachable with the keyboard",
  },
  order: {
    id: "keyboard-order",
    impact: "moderate",
    tag: "wcag243",
    help: "Focus order should follow the page",
  },
} as const;

/** Si una parada tiene varios problemas, en el dibujo manda el más grave. */
const PROBLEM_ORDER = ["trap", "focus", "order"] as const;

function toRule(problem: keyof typeof RULES, nodes: readonly RawAxeNode[]): RawAxeRule[] {
  const { id, impact, tag, help } = RULES[problem];
  return nodes.length === 0
    ? []
    : [{ id, impact, description: help, help, tags: ["keyboard", tag], nodes }];
}

async function press(page: Page, walker: JSHandle<Walker>, key: string): Promise<Step> {
  await page.keyboard.press(key);
  return stepSchema.parse(await walker.evaluate((w) => w.step()));
}

/** Compara la pantalla con el foco puesto y quitado. Ante la duda, el foco se da por visible. */
async function focusIsInvisible(
  page: Page,
  walker: JSHandle<Walker>,
  isEmpty: boolean,
): Promise<boolean> {
  // Las animaciones se dan por terminadas: una sombra que aparece poco a poco también cuenta.
  // El borde de un elemento vacío es, según el sistema, nada o una raya: no dice dónde está el foco.
  const look = () =>
    page.screenshot({
      animations: "disabled",
      scale: "css",
      timeout: 3_000,
      ...(isEmpty ? { style: ":focus { outline: none !important; }" } : {}),
    });
  // En Linux dos capturas de lo mismo pueden variar. Si una pareja sale idéntica, el foco no se ve.
  // shortcut: solo se repite con elementos vacíos, ampliarlo si el resto también varía.
  for (let attempt = 0; attempt < (isEmpty ? EMPTY_ATTEMPTS : 1); attempt += 1) {
    const focused = await look();
    const blurred = (await walker.evaluate((w) => w.blur())) === true ? await look() : null;
    await walker.evaluate((w) => w.refocus());
    if (blurred === null) {
      return false;
    }
    if (focused.equals(blurred)) {
      return true;
    }
  }
  return false;
}

async function walk(page: Page, deadline: number): Promise<KeyboardWalk> {
  const walker = (await page.evaluateHandle(WALKER)) as JSHandle<Walker>;
  await walker.evaluate((w) => w.start());

  const problems = { trap: [] as number[], focus: [] as number[], order: [] as number[] };
  const visits: number[] = [];
  let trapIsCertain = false;
  let complete = false;
  let count = 0;
  let innerPresses = 0;

  const visit = async (step: Step): Promise<void> => {
    visits.push(step.index);
    innerPresses = 0;
    if (step.status !== "new") {
      return;
    }
    count = step.index + 1;
    const isEmpty = step.focus === "compare-empty";
    if ((isEmpty || step.focus === "compare") && (await focusIsInvisible(page, walker, isEmpty))) {
      problems.focus.push(step.index);
    }
    if (step.jump) {
      problems.order.push(step.index);
    }
  };

  /** Pulsa una tecla hasta salir del bucle de paradas. Null si no se sale. */
  const leave = async (key: string, loop: ReadonlySet<number>): Promise<Step | null> => {
    for (let index = 0; index <= loop.size; index += 1) {
      const step = await press(page, walker, key);
      if (step.status === "end" || !loop.has(step.index)) {
        return step;
      }
    }
    return null;
  };

  while (count < MAX_STOPS && Date.now() < deadline) {
    let step = await press(page, walker, "Tab");
    if (step.status === "inner") {
      innerPresses += 1;
      if (innerPresses > MAX_INNER_PRESSES) {
        break;
      }
      continue;
    }
    if (step.status === "repeat") {
      if ((await walker.evaluate((w) => w.pending())) !== true) {
        complete = true;
        break;
      }
      const loop = new Set(visits.slice(visits.lastIndexOf(step.index)));
      await page.keyboard.press("Escape");
      const out = await leave("Tab", loop);
      if (out === null) {
        // En una ventana abierta, dar vueltas dentro es lo correcto: no es un atasco.
        // shortcut: no mira lo que hay detrás de la ventana, cerrarla cuando haga falta.
        const inDialog = await walker.evaluate((w, index) => w.inDialog(index), step.index);
        if (inDialog !== true) {
          problems.trap.push(step.index);
          trapIsCertain = (await leave("Shift+Tab", loop)) === null;
        }
        break;
      }
      if (out.status === "repeat") {
        // Ha vuelto a una parada anterior al bucle: la página da vueltas sin llegar al resto.
        break;
      }
      step = out;
    }
    if (step.status === "end") {
      complete = true;
      break;
    }
    await visit(step);
  }

  const rule = async (problem: keyof typeof problems): Promise<RawAxeRule[]> => {
    const nodes = await walker.evaluate((w, list) => w.describe(list), problems[problem]);
    return toRule(problem, z.array(nodeSchema).parse(nodes).map(toNode));
  };
  const trap = await rule("trap");
  const focus = await rule("focus");
  const order = await rule("order");
  // Si el recorrido no llegó al final, no se puede decir que a algo no se llega.
  const unreached = complete
    ? unreachedSchema.parse(await walker.evaluate((w) => w.unreached()))
    : [];
  const certain = unreached.filter((node) => node.certain);
  const doubtful = unreached.filter((node) => !node.certain);

  await walker.evaluate((w) => w.finish());

  return {
    violations: [
      ...(trapIsCertain ? trap : []),
      ...focus,
      ...toRule("unreachable", certain.map(toNode)),
    ],
    incomplete: [
      ...(trapIsCertain ? [] : trap),
      ...toRule("unreachable", doubtful.map(toNode)),
      ...order,
    ],
    measure: async (toBox) => {
      const measured = z
        .object({ stops: z.array(z.unknown()), missed: z.array(z.unknown()) })
        .parse(await walker.evaluate((w) => w.boxes()));
      return {
        complete,
        stops: measured.stops.slice(0, MAX_STOPS).map((value, index) => {
          const problem = PROBLEM_ORDER.find((name) => problems[name].includes(index));
          return { box: toBox(value), ...(problem !== undefined ? { problem } : {}) };
        }),
        unreachable: measured.missed
          .map(toBox)
          .filter((box) => box !== null)
          .slice(0, MAX_NODES_PER_FINDING),
      };
    },
  };
}

/** Un elemento dentro de shadow DOM lleva la ruta completa en una sola entrada, como en axe. */
function toNode({ target, html }: z.infer<typeof nodeSchema>): RawAxeNode {
  return { target: target.length > 1 ? [target] : target, html };
}

/**
 * Recorre la página solo con el tabulador, como quien no usa ratón, y anota dónde se atasca, dónde
 * no se ve el foco y a qué controles no se llega. No pulsa botones ni envía formularios: lo que se
 * abre al pulsar queda fuera. Si falla o no da tiempo devuelve null y la auditoría sigue.
 */
export async function walkKeyboard(page: Page, budgetMs: number): Promise<KeyboardWalk | null> {
  if (budgetMs <= WRAP_UP_MS) {
    return null;
  }
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      resolve(null);
    }, budgetMs);
  });
  try {
    return await Promise.race([
      walk(page, Date.now() + budgetMs - WRAP_UP_MS).catch(() => null),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}
