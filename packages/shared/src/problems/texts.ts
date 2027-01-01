import type { KeyboardPath, ViewportName } from "../analysis.js";
import type { Language } from "../i18n.js";
import type { Level, ProblemGroup } from "./groups.js";
import type { PlainText } from "./plain.es.js";
import { plainText } from "./plain.js";

/** Plural sencillo: count(1, "problema", "problemas") → "1 problema". */
export function count(value: number, singular: string, plural: string): string {
  return `${String(value)} ${value === 1 ? singular : plural}`;
}

/**
 * Nombres sencillos de las reglas de axe más habituales. Lo que no esté aquí se muestra
 * con su nombre técnico, que sigue siendo útil para quien desarrolla.
 */
const RULE_NAMES_ES: Readonly<Record<string, string>> = {
  "image-alt": "Imagen sin descripción",
  "button-name": "Botón sin nombre",
  "link-name": "Enlace sin texto",
  "color-contrast": "Texto con poco contraste",
  "heading-order": "Títulos en desorden",
  label: "Campo sin etiqueta",
  "html-has-lang": "Página sin idioma indicado",
  "document-title": "Página sin título",
  list: "Lista mal construida",
  region: "Contenido fuera de regiones",
  "landmark-one-main": "Falta el contenido principal",
  "page-has-heading-one": "Falta el título principal",
  "duplicate-id": "Identificadores repetidos",
  "aria-allowed-attr": "Atributo ARIA no permitido",
  "dialog-focus": "Ventana sin foco",
  "dialog-escape": "Ventana que no se cierra",
  "form-error-silent": "Errores de formulario mudos",
  "reflow-horizontal-scroll": "No cabe a 320 px",
  "text-spacing-clipped": "Texto cortado al espaciarlo",
  "text-resize-clipped": "Texto cortado al 200 %",
  "keyboard-trap": "Teclado atascado",
  "keyboard-focus-visible": "Foco invisible",
  "keyboard-unreachable": "Control fuera del teclado",
  "keyboard-order": "Salto en el orden del teclado",
};

const RULE_NAMES_EN: Readonly<Record<string, string>> = {
  "image-alt": "Image without a description",
  "button-name": "Button without a name",
  "link-name": "Link without text",
  "color-contrast": "Text with low contrast",
  "heading-order": "Headings out of order",
  label: "Field without a label",
  "html-has-lang": "Page without a declared language",
  "document-title": "Page without a title",
  list: "Badly built list",
  region: "Content outside regions",
  "landmark-one-main": "Main content is missing",
  "page-has-heading-one": "Main heading is missing",
  "duplicate-id": "Repeated ids",
  "aria-allowed-attr": "ARIA attribute not allowed",
  "dialog-focus": "Dialog without focus",
  "dialog-escape": "Dialog that won’t close",
  "form-error-silent": "Silent form errors",
  "reflow-horizontal-scroll": "Doesn’t fit at 320 px",
  "text-spacing-clipped": "Text cut off by spacing",
  "text-resize-clipped": "Text cut off at 200%",
  "keyboard-trap": "Keyboard trap",
  "keyboard-focus-visible": "Invisible focus",
  "keyboard-unreachable": "Control out of keyboard reach",
  "keyboard-order": "Jump in the keyboard order",
};

export function ruleName(ruleId: string, language: Language): string {
  return language === "en"
    ? (RULE_NAMES_EN[ruleId] ?? `Technical rule ${ruleId}`)
    : (RULE_NAMES_ES[ruleId] ?? `Regla técnica ${ruleId}`);
}

/** Título llano del problema; si la regla no lo tiene, el nombre de siempre. */
export function problemTitle(ruleId: string, language: Language): string {
  return plainText(ruleId, language)?.title ?? ruleName(ruleId, language);
}

type Sense = NonNullable<PlainText["example"]>["sense"];
type Sizes = Readonly<Record<ViewportName, string>>;

/** Frases que dicen igual la web y el informe descargable. */
export interface ProblemTexts {
  readonly headline: Readonly<Record<Level, (n: number) => string>> & {
    readonly none: () => string;
  };
  readonly rest: (n: number) => string;
  readonly toReview: (n: number) => string;
  readonly level: Readonly<Record<Level, string>>;
  readonly listTitle: string;
  readonly reviewTitle: string;
  readonly captureTitle: string;
  readonly captureAlt: (size: string, page: string) => string;
  readonly size: Sizes;
  readonly keyboardTitle: string;
  /** Resumen del recorrido: es también lo que oye quien no ve el dibujo. */
  readonly keyboardSummary: (path: KeyboardPath) => string;
  readonly keyboardLegend: string;
  readonly detailImage: (title: string) => string;
  readonly wholePage: string;
  readonly notVisible: string;
  readonly now: Readonly<Record<Sense, string>>;
  readonly fixed: string;
  readonly howToFix: string;
  readonly where: string;
  readonly onlyIn: Sizes;
  readonly everySize: string;
  readonly technical: string;
  readonly needsReviewHelp: string;
  readonly affected: (value: number) => string;
}

export const PROBLEM_TEXTS: Readonly<Record<Language, ProblemTexts>> = {
  es: {
    headline: {
      blocks: (n: number): string =>
        `Hay ${count(n, "cosa que impide", "cosas que impiden")} usar esta web`,
      hard: (n: number): string =>
        `Hay ${count(n, "cosa que hace", "cosas que hacen")} difícil usar esta web`,
      annoying: (n: number): string => `Hay ${count(n, "detalle", "detalles")} que mejorar`,
      unknown: (n: number): string => `Hay ${count(n, "detalle", "detalles")} que mejorar`,
      none: (): string => "No hemos encontrado problemas automáticos",
    },
    rest: (n: number): string =>
      n === 1
        ? "Otra cosa la hace más incómoda."
        : `Otras ${String(n)} cosas la hacen más incómoda.`,
    toReview: (n: number): string =>
      n === 1
        ? "Un punto lo tiene que mirar una persona."
        : `${String(n)} puntos los tiene que mirar una persona.`,
    level: {
      blocks: "Impide usarla",
      hard: "La hace difícil",
      annoying: "Molesta un poco",
      unknown: "Gravedad sin valorar",
    },
    listTitle: "Problemas, del más grave al menos grave",
    reviewTitle: "Para que lo mire una persona",
    captureTitle: "Captura de la página",
    captureAlt: (size: string, page: string): string => `Captura de ${page} en ${size}`,
    size: { mobile: "Móvil", tablet: "Tablet", desktop: "Escritorio" },
    keyboardTitle: "Recorrido con el teclado",
    keyboardSummary: ({ stops, unreachable, complete }): string =>
      [
        `El tabulador para en ${count(stops.length, "sitio", "sitios")}.`,
        `Paradas con algún problema: ${String(stops.filter(({ problem }) => problem).length)}.`,
        complete
          ? `Controles a los que no llega: ${String(unreachable.length)}.`
          : "No se pudo llegar al final, así que no sabemos qué se queda fuera.",
      ].join(" "),
    keyboardLegend:
      "Los números siguen el orden del tabulador. En un cuadrado rojo, las paradas con algún problema. Con una ✕, lo que se pulsa con el ratón y el teclado no alcanza. No se pulsa ningún botón, así que lo que se abre al pulsar no está revisado.",
    detailImage: (title: string): string => `Detalle de la captura: ${title}`,
    wholePage: "Afecta a toda la página.",
    notVisible: "No se puede señalar en la captura: está oculto o fuera de ella.",
    now: { heard: "Ahora se oye", seen: "Ahora se ve", outline: "Ahora el índice" },
    fixed: "Arreglado, por ejemplo",
    howToFix: "Cómo se arregla.",
    where: "Dónde pasa.",
    onlyIn: { mobile: "Solo en móvil", tablet: "Solo en tablet", desktop: "Solo en escritorio" },
    everySize: "En todos los tamaños revisados",
    technical: "Detalles para quien programa",
    needsReviewHelp:
      "La herramienta no puede decidirlo sola. Una persona debe comprobar si la página cumple.",
    affected: (value: number): string => count(value, "elemento afectado", "elementos afectados"),
  },
  en: {
    headline: {
      blocks: (n: number): string =>
        `${count(n, "thing stops", "things stop")} people from using this site`,
      hard: (n: number): string =>
        `${count(n, "thing makes", "things make")} this site hard to use`,
      annoying: (n: number): string => `${count(n, "detail", "details")} to improve`,
      unknown: (n: number): string => `${count(n, "detail", "details")} to improve`,
      none: (): string => "We found no automatic problems",
    },
    rest: (n: number): string =>
      n === 1
        ? "One more thing makes it less comfortable."
        : `${String(n)} more things make it less comfortable.`,
    toReview: (n: number): string =>
      n === 1
        ? "One point needs a person to look at it."
        : `${String(n)} points need a person to look at them.`,
    level: {
      blocks: "Stops people using it",
      hard: "Makes it hard to use",
      annoying: "A bit annoying",
      unknown: "Severity not rated",
    },
    listTitle: "Problems, from most to least serious",
    reviewTitle: "For a person to look at",
    captureTitle: "Screenshot of the page",
    captureAlt: (size: string, page: string): string => `Screenshot of ${page} on ${size}`,
    size: { mobile: "Mobile", tablet: "Tablet", desktop: "Desktop" },
    keyboardTitle: "Keyboard path",
    keyboardSummary: ({ stops, unreachable, complete }): string =>
      [
        `The Tab key stops in ${count(stops.length, "place", "places")}.`,
        `Stops with a problem: ${String(stops.filter(({ problem }) => problem).length)}.`,
        complete
          ? `Controls it can’t reach: ${String(unreachable.length)}.`
          : "It couldn’t get to the end, so we don’t know what is left out.",
      ].join(" "),
    keyboardLegend:
      "The numbers follow the Tab order. Stops with a problem are in a red square. A ✕ marks what works with a mouse but the keyboard can’t reach. No button is pressed, so anything that opens on click is not checked.",
    detailImage: (title: string): string => `Close-up of the screenshot: ${title}`,
    wholePage: "It affects the whole page.",
    notVisible: "It can’t be marked on the screenshot: it’s hidden or outside it.",
    now: { heard: "Now you hear", seen: "Now you see", outline: "Outline now" },
    fixed: "Fixed, for example",
    howToFix: "How to fix it.",
    where: "Where it happens.",
    onlyIn: { mobile: "Only on mobile", tablet: "Only on tablet", desktop: "Only on desktop" },
    everySize: "On every size checked",
    technical: "Details for developers",
    needsReviewHelp:
      "The tool cannot decide this on its own. A person has to check whether the page passes.",
    affected: (value: number): string => count(value, "affected element", "affected elements"),
  },
};

/** Páginas y, si se revisó más de un tamaño, en cuáles aparece. */
export function whereText(
  group: ProblemGroup,
  sizes: readonly ViewportName[],
  language: Language,
): string {
  const t = PROBLEM_TEXTS[language];
  const pages = [...new Set(group.findings.flatMap(({ pageUrl }) => pageUrl ?? []))];
  const found = sizes.filter((size) =>
    group.findings.some(({ viewport }) => (viewport ?? "desktop") === size),
  );
  const [only] = found;
  const sizeText =
    sizes.length < 2 || only === undefined
      ? ""
      : found.length === sizes.length
        ? t.everySize
        : found.length === 1
          ? t.onlyIn[only]
          : found.map((size) => t.size[size]).join(", ");
  const elements = t.affected(
    Math.max(...group.findings.map(({ affectedNodeCount }) => affectedNodeCount)),
  );
  return `${[pages.join(", ") || elements, sizeText].filter((part) => part !== "").join(". ")}.`;
}
