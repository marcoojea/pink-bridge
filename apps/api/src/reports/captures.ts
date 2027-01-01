import {
  boxesIn,
  cropAround,
  firstPlace,
  keyboardMarks,
  problemTitle,
  PROBLEM_TEXTS,
  spreadPins,
  type Box,
  type Language,
  type ProblemGroup,
  type Screenshot,
} from "@pink-bridge/shared";
import { escapeHtml } from "./escape.js";
import { REPORT_TEXTS } from "./texts.js";

export interface ReportCapture extends Screenshot {
  /** Imagen JPEG. */
  readonly data: Buffer;
}

/** Lado de los números y distancia a la esquina del elemento, en px de pantalla. */
const PIN = 28;
const PIN_OFFSET = 16;
/** Anchos para los que se separan los números; el CSS elige según el hueco que tenga la captura. */
const WIDE = 720;
const NARROW = 288;
/** Alto máximo de una captura impresa, para que quepa en la primera hoja, bajo el titular. */
const PRINT_HEIGHT_CM = 15;

const percent = (value: number, total: number): string => `${((value / total) * 100).toFixed(2)}%`;

function imageOf(capture: Screenshot): string {
  return `<use href="#captura-${String(capture.index)}" width="${String(capture.width)}" height="${String(capture.height)}" />`;
}

function outline({ x, y, width, height }: Box): string {
  const place = `x="${String(x)}" y="${String(y)}" width="${String(width)}" height="${String(height)}" rx="6"`;
  return `<rect ${place} class="halo" /><rect ${place} />`;
}

/** Cada imagen va una sola vez en el fichero; la captura y los recortes la reutilizan. */
export function renderImages(captures: readonly ReportCapture[]): string {
  if (captures.length === 0) {
    return "";
  }
  const symbols = captures
    .map(
      ({ index, width, height, data }) =>
        `<symbol id="captura-${String(index)}" viewBox="0 0 ${String(width)} ${String(height)}"><image href="data:image/jpeg;base64,${data.toString("base64")}" width="${String(width)}" height="${String(height)}" /></symbol>`,
    )
    .join("");
  return `<svg width="0" height="0" aria-hidden="true" style="position:absolute;width:0;height:0">${symbols}</svg>`;
}

function captureName(capture: Screenshot, language: Language): string {
  const page = capture.pageUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return escapeHtml(`${page} · ${PROBLEM_TEXTS[language].size[capture.viewport]}`);
}

function captureFrame(
  capture: ReportCapture,
  captures: readonly ReportCapture[],
  groups: readonly ProblemGroup[],
  language: Language,
): string {
  const texts = PROBLEM_TEXTS[language];
  const marked = groups.flatMap((group) => {
    const boxes = boxesIn(group, capture, captures);
    const [first] = boxes;
    return first ? [{ group, boxes, first }] : [];
  });
  const spotsAt = (width: number): { x: string; y: string }[] => {
    const scale = width / capture.width;
    const height = capture.height * scale;
    return spreadPins(
      marked.map(({ first }) => ({
        x: Math.max(0, first.x) * scale - PIN_OFFSET,
        y: Math.max(0, first.y) * scale - PIN_OFFSET,
      })),
      PIN,
      { width, height },
    ).map(({ x, y }) => ({ x: percent(x, width), y: percent(y, height) }));
  };
  const wide = spotsAt(WIDE);
  const narrow = spotsAt(NARROW);
  const pins = marked
    .map(({ group }, position) => {
      const number = String(group.number);
      const at = wide[position];
      const small = narrow[position];
      const style =
        at && small ? `--x:${at.x};--y:${at.y};--sx:${small.x};--sy:${small.y}` : undefined;
      return `<a class="pin" href="#problema-${number}" aria-label="${escapeHtml(`${number}: ${problemTitle(group.ruleId, language)}`)}" style="${style ?? ""}">${number}</a>`;
    })
    .join("");
  const alt = escapeHtml(texts.captureAlt(texts.size[capture.viewport], capture.pageUrl));
  const printWidth = ((PRINT_HEIGHT_CM * capture.width) / capture.height).toFixed(1);

  return `${marked.length === 0 ? `<p class="muted">${REPORT_TEXTS[language].noMarks}</p>` : ""}
  <div class="scroll" role="region" tabindex="0" aria-label="${captureName(capture, language)}" style="--print-width:${printWidth}cm"><div class="frame"><svg viewBox="0 0 ${String(capture.width)} ${String(capture.height)}" role="img" aria-label="${alt}">${imageOf(capture)}${marked.flatMap(({ boxes }) => boxes.map(outline)).join("")}</svg>${pins}</div></div>`;
}

/** Las capturas con los números de la lista. A la vista, la de escritorio; las demás, plegadas. */
export function renderCaptures(
  captures: readonly ReportCapture[],
  groups: readonly ProblemGroup[],
  language: Language,
): string {
  const main = captures.find(({ viewport }) => viewport === "desktop") ?? captures[0];
  if (main === undefined) {
    return "";
  }
  const frame = (capture: ReportCapture): string =>
    captureFrame(capture, captures, groups, language);
  const others = captures
    .filter((capture) => capture !== main)
    .map(
      (capture) =>
        `<details class="${capture.viewport}"><summary>${captureName(capture, language)}</summary>${frame(capture)}</details>`,
    )
    .join("\n");
  return `<section>
  <h2>${PROBLEM_TEXTS[language].captureTitle}</h2>
  <p>${REPORT_TEXTS[language].capturesNote}</p>
  <figure class="${main.viewport}"><figcaption>${captureName(main, language)}</figcaption>${frame(main)}</figure>
  ${others}
</section>`;
}

/** Número de cada parada, en píxeles de una captura mostrada a WIDE. */
const STOP = 26;

function keyboardFrame(capture: ReportCapture, language: Language): string {
  const path = capture.keyboard;
  if (path === undefined || path.stops.length + path.unreachable.length === 0) {
    return "";
  }
  const texts = PROBLEM_TEXTS[language];
  // shortcut: los números encogen con la captura en pantallas estrechas, moverlos con CSS si molesta.
  const unit = capture.width / WIDE;
  const side = STOP * unit;
  const marks = keyboardMarks(path, side, capture);
  const label = (x: number, y: number, text: string, failed: boolean): string => {
    const shape = failed
      ? `<rect x="${(x - side / 2).toFixed(1)}" y="${(y - side / 2).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" />`
      : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(side / 2).toFixed(1)}" />`;
    return `<g class="${failed ? "stop failed" : "stop"}">${shape}<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${(13 * unit).toFixed(1)}">${text}</text></g>`;
  };
  const line = `<polyline points="${marks.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}" />`;
  const missed = path.unreachable
    .map((box) => outline(box) + label(box.x + box.width, box.y, "✕", true))
    .join("");
  const stops = marks
    .map(({ number, x, y, failed }) => label(x, y, String(number), failed))
    .join("");
  const summary = escapeHtml(texts.keyboardSummary(path));
  const printWidth = ((PRINT_HEIGHT_CM * capture.width) / capture.height).toFixed(1);
  return `<p>${summary}</p>
  <div class="scroll keyboard" role="region" tabindex="0" aria-label="${escapeHtml(texts.keyboardTitle)}: ${captureName(capture, language)}" style="--print-width:${printWidth}cm"><svg viewBox="0 0 ${String(capture.width)} ${String(capture.height)}" role="img" aria-label="${summary}">${imageOf(capture)}${line}${missed}${stops}</svg></div>`;
}

/** Camino del tabulador sobre la captura de escritorio; el de las demás páginas, plegado. */
export function renderKeyboard(captures: readonly ReportCapture[], language: Language): string {
  const texts = PROBLEM_TEXTS[language];
  const [main, ...others] = captures.flatMap((capture) => {
    const frame = keyboardFrame(capture, language);
    return frame === "" ? [] : [{ name: captureName(capture, language), frame }];
  });
  if (main === undefined) {
    return "";
  }
  return `<section>
  <h2>${texts.keyboardTitle}</h2>
  <p>${texts.keyboardLegend}</p>
  <figure><figcaption>${main.name}</figcaption>${main.frame}</figure>
  ${others.map(({ name, frame }) => `<details><summary>${name}</summary>${frame}</details>`).join("\n")}
</section>`;
}

/** Trozo ampliado de la captura alrededor del problema; vacío si no se puede señalar. */
export function renderCrop(
  group: ProblemGroup,
  captures: readonly ReportCapture[],
  language: Language,
): string {
  const main = captures.find(({ viewport }) => viewport === "desktop");
  const place = firstPlace(group, captures, main);
  if (place === null) {
    return "";
  }
  const { x, y, width, height } = cropAround(place.box, place.capture);
  const title = PROBLEM_TEXTS[language].detailImage(problemTitle(group.ruleId, language));
  return `<div class="crop"><svg viewBox="${[x, y, width, height].map(String).join(" ")}" role="img" aria-label="${escapeHtml(title)}">${imageOf(place.capture)}${outline(place.box)}</svg></div>`;
}
