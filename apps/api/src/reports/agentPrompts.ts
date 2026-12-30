import { randomBytes } from "node:crypto";
import {
  DEFAULT_LANGUAGE,
  findingText,
  type Analysis,
  type Finding,
  type Language,
  type ReviewState,
} from "@pink-bridge/shared";
import { AGENT_TEXTS } from "./texts.js";

/**
 * Documento Markdown para entregar las incidencias a un agente de código (Claude Code, Codex…).
 * Los fragmentos HTML vienen de una web externa: van como datos, delimitados por una marca aleatoria
 * que cambia en cada exportación, de modo que la página no pueda cerrar el bloque ni fingir instrucciones.
 */
export function buildAgentPrompts(
  analysis: Analysis,
  findings: readonly Finding[],
  reviews: readonly ReviewState[],
  language: Language = DEFAULT_LANGUAGE,
): string {
  const texts = AGENT_TEXTS[language];
  const nonce = randomBytes(8).toString("hex");
  const open = `<${texts.tag}-${nonce}>`;
  const close = `</${texts.tag}-${nonce}>`;
  const reviewById = new Map(reviews.map((review) => [review.findingId, review]));
  const pending = findings.filter((finding) => reviewById.get(finding.id)?.status !== "accepted");

  const sections = pending.map((finding, index) => {
    const where = [finding.pageUrl ?? analysis.url, finding.viewport ?? "desktop"].join(" · ");
    const text = findingText(finding, language);
    const selectors = finding.nodes.map((node) => node.selector).filter(Boolean);
    const snippets =
      finding.nodes
        .flatMap((node) => node.evidence.filter((item) => item.type === "html_snippet"))
        .map((item) => item.content.replace(/~{4,}/g, "~~~"))
        .join("\n\n") || texts.noSnippet;

    return [
      `## ${String(index + 1)}. ${finding.ruleId} (${finding.impact}, ${texts.kinds[finding.kind]})`,
      "",
      `${texts.where}: ${where}`,
      "",
      `${texts.recommendation}: ${text.recommendation}`,
      "",
      selectors.length > 0
        ? `${texts.selectors}: ${selectors.map((s) => `\`${s.replace(/`/g, "")}\``).join(", ")}`
        : "",
      "",
      open,
      `${texts.description}: ${text.description.replace(/\s+/g, " ")}`,
      "",
      "~~~~html",
      snippets,
      "~~~~",
      close,
      "",
      texts.verify,
      "",
    ].join("\n");
  });

  return [
    `# ${texts.title}`,
    "",
    `${texts.url}: ${analysis.normalizedUrl}`,
    `${texts.audit}: ${analysis.id} (${analysis.createdAt})`,
    "",
    `## ${texts.instructions}`,
    "",
    ...texts.rules(open, close).map((rule) => `- ${rule}`),
    "",
    pending.length === 0 ? texts.nothingPending : `${texts.pending}: ${String(pending.length)}`,
    "",
    ...sections,
  ].join("\n");
}
