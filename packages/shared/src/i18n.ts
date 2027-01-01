import { z } from "zod";
import type { AnalysisErrorCode, Finding } from "./analysis.js";

export const LANGUAGES = ["es", "en"] as const;
export const languageSchema = z.enum(LANGUAGES);
export type Language = z.infer<typeof languageSchema>;
export const DEFAULT_LANGUAGE: Language = "es";

interface RuleText {
  readonly description: string;
  readonly recommendation: string;
}

/**
 * Las incidencias se guardan siempre en español: la huella de las reglas `qa-*` incluye su descripción,
 * y cambiarla rompería las líneas base. El inglés se aplica solo al mostrar, a partir de la regla.
 */
export const RULES_EN: Readonly<Record<string, RuleText>> = {
  "image-alt": {
    description: "An image has no alternative text, so a screen reader cannot describe it.",
    recommendation:
      'Add a descriptive alt attribute. If the image is decorative, use alt="" or aria-hidden="true".',
  },
  "button-name": {
    description:
      "A button has no accessible name: people using a screen reader cannot tell what it does.",
    recommendation:
      "Add visible text, aria-label or aria-labelledby describing what the button does.",
  },
  "link-name": {
    description:
      "A link has no accessible text, so its destination or purpose is unclear out of context.",
    recommendation: "Write text that describes where the link goes, or use aria-label.",
  },
  "color-contrast": {
    description:
      "The contrast between the text and its background is too low to read it comfortably.",
    recommendation: "Raise the contrast to at least 4.5:1 for normal text or 3:1 for large text.",
  },
  "heading-order": {
    description: "Headings skip levels, so the structure of the document is not consistent.",
    recommendation:
      "Use consecutive heading levels (h1, h2, h3…) that follow the content hierarchy.",
  },
  "document-title": {
    description: "The page has no descriptive title.",
    recommendation: "Add a unique, descriptive title element in the head.",
  },
  "html-has-lang": {
    description:
      "The document does not declare its language, so screen readers cannot pick the right voice.",
    recommendation: 'Declare the language on the html element, for example lang="en".',
  },
  "html-lang-valid": {
    description: "The language declared in the document is not a valid code.",
    recommendation: 'Use a valid BCP 47 language code, for example "es" or "en-GB".',
  },
  label: {
    description: "A form field has no associated label.",
    recommendation: "Associate a label element using for/id, or wrap the field in the label.",
  },
  "duplicate-id": {
    description: "Some ids are duplicated, so references by id may point to the wrong element.",
    recommendation: "Make every id in the document unique.",
  },
  "duplicate-id-aria": {
    description: "A duplicated id breaks the ARIA relationships that rely on it.",
    recommendation:
      "Make the id referenced by aria-labelledby, aria-describedby or other ARIA attributes unique.",
  },
  "aria-valid-attr-value": {
    description: "An ARIA attribute has an invalid value.",
    recommendation: "Fix the value of the ARIA attribute according to the WAI-ARIA specification.",
  },
  "aria-required-attr": {
    description: "An element with an ARIA role lacks the attributes that role requires.",
    recommendation: "Add the ARIA attributes the role requires, or change the role.",
  },
  "aria-allowed-attr": {
    description: "An ARIA attribute is not allowed for the role of the element.",
    recommendation: "Remove the attribute or use a role that supports it.",
  },
  region: {
    description:
      "Some content is outside any landmark, so screen reader users cannot jump straight to it.",
    recommendation: "Group the content in landmarks such as main, nav, header or footer.",
  },
  "landmark-one-main": {
    description: "The page has no main landmark.",
    recommendation: "Wrap the main content in a main element.",
  },
  bypass: {
    description: "The page offers no way to skip repeated navigation blocks.",
    recommendation: "Add a link that skips to the main content, or use landmarks.",
  },
  "page-has-heading-one": {
    description: "The page has no level 1 heading.",
    recommendation: "Add an h1 that describes the main content of the page.",
  },
  list: {
    description:
      "A list contains elements that are not list items, so its structure is lost when read aloud.",
    recommendation: "Use only li elements inside ul or ol.",
  },
  listitem: {
    description: "A list item is not inside a list.",
    recommendation: "Place li elements inside ul or ol.",
  },
  "meta-viewport": {
    description: "The viewport settings stop people from zooming in.",
    recommendation: "Remove user-scalable=no and low maximum-scale values to allow 200% zoom.",
  },
  "frame-title": {
    description:
      "An iframe has no title, so people using a screen reader cannot tell what it contains.",
    recommendation: "Add a descriptive title attribute to the iframe.",
  },
  "select-name": {
    description: "A dropdown has no accessible name.",
    recommendation: "Give the select a label using label, aria-label or aria-labelledby.",
  },
  "input-button-name": {
    description: "An input button has no accessible text.",
    recommendation: "Add a value attribute or aria-label to the input button.",
  },
  "role-img-alt": {
    description: 'An element with role="img" has no alternative text.',
    recommendation: "Add aria-label or aria-labelledby with a description of the content.",
  },
  tabindex: {
    description: "A tabindex greater than 0 changes the natural tab order.",
    recommendation: 'Use tabindex="0" or "-1" and keep the document order.',
  },
  "scrollable-region-focusable": {
    description: "A scrollable region cannot receive keyboard focus.",
    recommendation:
      'Make the region focusable with tabindex="0", or make sure it contains focusable elements.',
  },
  "nested-interactive": {
    description: "An interactive control contains other interactive controls.",
    recommendation: "Do not nest interactive controls; make them sibling elements.",
  },
  "dialog-focus": {
    description: "When the dialog opens, keyboard focus stays outside it.",
    recommendation: "Move focus to the first control of the dialog on open and return it on close.",
  },
  "dialog-escape": {
    description: "The dialog does not close with the Escape key.",
    recommendation:
      "Close the dialog on Escape, or make sure there is another clear way out with the keyboard.",
  },
  "form-error-silent": {
    description:
      "Submitting the empty form changes the screen, but no field is marked as invalid and the error is not announced.",
    recommendation:
      "Mark fields with aria-invalid, describe the error with aria-describedby and focus the first one or announce it with role=alert.",
  },
  "reflow-horizontal-scroll": {
    description: "At 320 pixels wide this element forces horizontal scrolling.",
    recommendation: "Use relative widths, max-width: 100% and let rows wrap.",
  },
  "text-spacing-clipped": {
    description: "When text spacing grows, this element cuts off part of the content.",
    recommendation:
      "Do not fix the height of text boxes; use min-height and avoid overflow: hidden.",
  },
  "text-resize-clipped": {
    description: "With text at 200%, this element cuts off part of the content.",
    recommendation: "Use relative units and do not fix the height of text boxes.",
  },
  "keyboard-trap": {
    description:
      "Keyboard focus enters this element and neither Tab nor Escape gets it out: the rest of the page is out of reach.",
    recommendation:
      "Do not block the Tab key in keyboard handlers, or let Escape leave the element and say so.",
  },
  "keyboard-focus-visible": {
    description: "The element receives keyboard focus, but nothing changes on screen.",
    recommendation:
      "Do not remove the outline without another indicator; define a clear :focus-visible style.",
  },
  "keyboard-unreachable": {
    description: "This control works with a mouse, but the Tab key does not reach it.",
    recommendation:
      'Use button or a with href. If that is not possible, add role, tabindex="0" and respond to Enter and Space.',
  },
  "keyboard-order": {
    description: "When pressing Tab, focus jumps to an element shown before the previous one.",
    recommendation:
      "Make the HTML order match the visual order; avoid order, row-reverse and positive tabindex.",
  },
};

const GENERIC_RECOMMENDATION_EN =
  "Check the rule in the axe-core documentation and fix the element shown.";

/** Motivos de fallo en inglés. Por código, porque el mensaje guardado está en español. */
export const ERROR_MESSAGES_EN: Readonly<Record<AnalysisErrorCode, string>> = {
  invalid_url: "The URL is not valid, or it uses a port that is not allowed.",
  url_too_long: "The URL is longer than allowed.",
  unsupported_protocol: "Only http and https URLs are supported.",
  credentials_in_url: "The URL cannot include credentials.",
  sensitive_query_parameter: "The URL has parameters that may contain credentials or tokens.",
  blocked_destination: "This destination is not allowed.",
  dns_error: "The host name could not be resolved.",
  navigation_timeout: "The page took too long to load.",
  navigation_failed: "The page could not be loaded.",
  certificate_error: "The HTTPS certificate of the page is not valid.",
  http_error: "The page responded with an HTTP error.",
  non_html_content: "The resource is not an HTML page.",
  response_too_large: "A resource on the page exceeds the maximum size.",
  browser_error: "The audit browser could not be started.",
  checks_error: "The accessibility checks could not be completed.",
  analysis_timeout: "The audit took longer than allowed.",
  interrupted: "The audit was interrupted when the server restarted.",
  persistence_error: "The results of the audit could not be saved.",
};

/** Mensaje de un fallo de auditoría en el idioma pedido. Conserva el estado HTTP si se conoce. */
export function errorMessageFor(code: string, spanishMessage: string, language: Language): string {
  if (language === "es") {
    return spanishMessage;
  }
  const text = (ERROR_MESSAGES_EN as Readonly<Record<string, string>>)[code];
  if (text === undefined) {
    return spanishMessage;
  }
  const status = code === "http_error" ? /HTTP (\d{3})/.exec(spanishMessage)?.[1] : undefined;
  return status === undefined ? text : `The page responded with HTTP status ${status}.`;
}

interface QaText {
  readonly pattern: RegExp;
  readonly describe: (groups: readonly string[]) => string;
  readonly recommendation: string;
}

/** «(y 3 más)» al final de una lista recortada. */
function listed(value: string): string {
  return value.replace(/ \(y (\d+) más\)$/, " (and $1 more)");
}

const QA_EN: Readonly<Record<string, QaText>> = {
  "qa-resource-error": {
    pattern: /^Recursos que responden con error HTTP: ([\s\S]*)$/,
    describe: ([items = ""]) => `Resources that respond with an HTTP error: ${listed(items)}`,
    recommendation: "Fix or remove the broken resources (images, scripts, style sheets).",
  },
  "qa-mixed-content": {
    pattern: /^La página HTTPS carga recursos por HTTP: ([\s\S]*)$/,
    describe: ([items = ""]) => `The HTTPS page loads resources over HTTP: ${listed(items)}`,
    recommendation: "Serve every resource over HTTPS.",
  },
  "qa-console-error": {
    pattern: /^Errores en la consola del navegador: ([\s\S]*)$/,
    describe: ([items = ""]) => `Errors in the browser console: ${listed(items)}`,
    recommendation: "Check whether the error affects the page. It may come from a third party.",
  },
  "qa-broken-link": {
    pattern: /^Enlaces a páginas con error HTTP: ([\s\S]*)$/,
    describe: ([items = ""]) => `Links to pages with an HTTP error: ${listed(items)}`,
    recommendation: "Fix the link destination or remove the link.",
  },
  "qa-form-no-feedback": {
    pattern: /^El formulario (\d+) acepta un envío vacío .* aunque tiene (\d+) campo/,
    describe: ([form = "", required = ""]) =>
      `Form ${form} accepts an empty submission without showing any error, although it has required fields (${required}) or typed fields.`,
    recommendation:
      "Validate on client and server, and show the error next to the field (aria-invalid and visible text).",
  },
  "qa-page-unreachable": {
    pattern: /^La página no se pudo auditar en (\w+) \((\w+)( \(HTTP \d+\))?\): ([\s\S]*)$/,
    describe: ([viewport = "", code = "", status = "", message = ""]) =>
      `The page could not be audited on ${viewport} (${code}${status}): ${errorMessageFor(code, message, "en")}`,
    recommendation: "Check that the page loads at this size and in this environment.",
  },
};

/** Texto de una incidencia en el idioma pedido. Los datos de la página se conservan tal cual. */
export function findingText(
  finding: Pick<Finding, "ruleId" | "description" | "recommendation" | "help">,
  language: Language,
): RuleText {
  if (language === "es") {
    return { description: finding.description, recommendation: finding.recommendation };
  }
  const rule = RULES_EN[finding.ruleId];
  if (rule !== undefined) {
    return rule;
  }
  const qa = QA_EN[finding.ruleId];
  if (qa !== undefined) {
    const match = qa.pattern.exec(finding.description);
    return {
      description: match === null ? finding.description : qa.describe(match.slice(1)),
      recommendation: qa.recommendation,
    };
  }
  // Una regla sin texto propio guarda la ayuda original de axe, que ya está en inglés.
  return { description: finding.help, recommendation: GENERIC_RECOMMENDATION_EN };
}

const COMPARISON_LIMITATIONS_EN: readonly (readonly [RegExp, string])[] = [
  [
    /^Solo se comparan las incidencias automáticas;.*$/,
    "Only automatic issues are compared; manual review checks are left out of the comparison.",
  ],
  [
    /^Una incidencia 'resuelta' ha desaparecido.*$/,
    "A “resolved” issue is gone from the second check. That is not a verified fix: it may be due to changes in the DOM, the content or the version of axe-core.",
  ],
  [
    /^Las coincidencias exactas requieren.*$/,
    "Exact matches need the same selector and the same sanitised HTML snippet. Approximate matches only share the rule and the snippet, and may not be the same element.",
  ],
  [
    /^Cada análisis evalúa la página en el momento de la carga;.*$/,
    "Each check looks at the page as it loads; states that appear after user interaction are not covered.",
  ],
  [
    /^Las versiones de axe-core difieren \((\S+) frente a (\S+)\);.*$/,
    "The axe-core versions differ ($1 and $2); the differences may come from the rules.",
  ],
];

/** Límites de una comparación en el idioma pedido. Una frase desconocida se deja como está. */
export function comparisonLimitationsIn(
  limitations: readonly string[],
  language: Language,
): readonly string[] {
  if (language === "es") {
    return limitations;
  }
  return limitations.map((text) => {
    const known = COMPARISON_LIMITATIONS_EN.find(([pattern]) => pattern.test(text));
    return known === undefined ? text : text.replace(known[0], known[1]);
  });
}
