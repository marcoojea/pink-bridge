import { findingText, type Finding, type Language, type Screenshot } from "@pink-bridge/shared";
import { escapeHtml } from "./report.js";
import { REPORT_TEXTS } from "./texts.js";

export interface ReportCapture extends Screenshot {
  /** Imagen JPEG. */
  readonly data: Buffer;
}

/** Radio de los números, en px de la captura. */
const PIN = 16;

function belongsTo(finding: Finding, capture: Screenshot): boolean {
  // Las revisiones de una sola página no registran página ni tamaño: su captura es la única.
  return (
    (finding.pageUrl ?? capture.pageUrl) === capture.pageUrl &&
    (finding.viewport ?? "desktop") === capture.viewport
  );
}

function captureFigure(
  capture: ReportCapture,
  findings: readonly Finding[],
  language: Language,
): string {
  const texts = REPORT_TEXTS[language];
  const marked = findings
    .filter((finding) => finding.kind === "automatic" && belongsTo(finding, capture))
    .map((finding) => ({
      text: findingText(finding, language).description,
      boxes: finding.nodes.flatMap((node) => (node.box !== undefined ? [node.box] : [])),
    }))
    .filter((item) => item.boxes.length > 0);

  const marks = marked
    .map((item, index) =>
      item.boxes
        .map((box) => {
          const x = Math.min(Math.max(box.x + box.width, PIN), capture.width - PIN);
          const y = Math.min(Math.max(box.y, PIN), capture.height - PIN);
          return `<rect x="${String(box.x)}" y="${String(box.y)}" width="${String(box.width)}" height="${String(box.height)}" rx="6" /><circle cx="${String(x)}" cy="${String(y)}" r="${String(PIN)}" /><text x="${String(x)}" y="${String(y + 6)}">${String(index + 1)}</text>`;
        })
        .join(""),
    )
    .join("");
  const where = `${escapeHtml(capture.pageUrl)} (${texts.viewports[capture.viewport]})`;
  const list =
    marked.length === 0
      ? `<p>${texts.noMarks}</p>`
      : `<ol>${marked.map((item) => `<li>${escapeHtml(item.text)}</li>`).join("")}</ol>`;

  return `<figure>
  <figcaption>${where}</figcaption>
  ${list}
  <svg class="${capture.viewport}" viewBox="0 0 ${String(capture.width)} ${String(capture.height)}" role="img" aria-label="${texts.captureOf} ${where}"><image href="data:image/jpeg;base64,${capture.data.toString("base64")}" width="${String(capture.width)}" height="${String(capture.height)}" />${marks}</svg>
</figure>`;
}

/** Sección del informe con cada captura y los problemas numerados encima. */
export function renderCaptures(
  captures: readonly ReportCapture[],
  findings: readonly Finding[],
  language: Language,
): string {
  if (captures.length === 0) {
    return "";
  }
  const texts = REPORT_TEXTS[language];
  return `<h2>${texts.captures}</h2>
  <p>${texts.capturesNote}</p>
  ${captures.map((capture) => captureFigure(capture, findings, language)).join("\n")}`;
}
