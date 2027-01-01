// Genera apps/web/public/demo/ a partir de dos auditorías reales de la página de ejemplo (tests/fixtures/horno).
// Usa el mismo código que la API y el CLI: no hay datos escritos a mano. Requiere Chromium de Playwright.
// Uso: npm run docs:demo-snapshot
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  analysisSchema,
  LANGUAGES,
  listAnalysesResponseSchema,
  listScreenshotsResponseSchema,
  type Analysis,
} from "@pink-bridge/shared";
import { compareAnalyses } from "../apps/api/src/analysis/compare.js";
import { runAudit, type AuditRun } from "../apps/api/src/cli/audit.js";
import { buildAgentPrompts } from "../apps/api/src/reports/agentPrompts.js";
import { buildReport, renderReportHtml, renderReportJson } from "../apps/api/src/reports/report.js";

const OUT = resolve("apps/web/public/demo");
const EXAMPLE = resolve("tests/fixtures/horno");
// La interfaz pide las incidencias en una sola página de 500: el snapshot debe caber en ella.
const FINDINGS_PAGE = 500;

const options = {
  url: "",
  demoSite: true,
  maxPages: 1,
  pauseMs: 0,
  failOnNew: false,
  minImpact: "serious" as const,
  includeReview: false,
  language: "es" as const,
};

function write(path: string, content: string | Buffer): void {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(path, content);
}

function writeJson(path: string, value: unknown): void {
  write(path, `${JSON.stringify(value, null, 2)}\n`);
}

function writeAnalysis(run: AuditRun, now: string): void {
  const { analysis, findings } = run;
  if (findings.length > FINDINGS_PAGE) {
    throw new Error(`El snapshot supera ${String(FINDINGS_PAGE)} incidencias.`);
  }
  const folder = join(OUT, "analyses", analysis.id);
  writeJson(join(OUT, "analyses", `${analysis.id}.json`), analysis);
  writeJson(join(folder, "findings.json"), {
    items: findings,
    total: findings.length,
    limit: FINDINGS_PAGE,
    offset: 0,
  });
  writeJson(join(folder, "reviews.json"), { items: [] });
  writeJson(join(folder, "criteria.json"), { items: [] });
  writeJson(
    join(folder, "screenshots.json"),
    listScreenshotsResponseSchema.parse({
      items: run.screenshots.map(({ index, pageUrl, viewport, width, height, keyboard }) => ({
        index,
        pageUrl,
        viewport,
        width,
        height,
        ...(keyboard !== undefined ? { keyboard } : {}),
      })),
    }),
  );
  for (const { index, data } of run.screenshots) {
    write(join(folder, "screenshots", `${String(index)}.jpg`), data);
  }

  for (const language of LANGUAGES) {
    const suffix = language === "es" ? "" : `.${language}`;
    const model = buildReport(analysis, findings, [], now, language);
    write(join(folder, `report${suffix}.json`), renderReportJson(model));
    write(join(folder, `report${suffix}.html`), renderReportHtml(model, findings));
    write(
      join(folder, `report-images${suffix}.html`),
      renderReportHtml(model, findings, run.screenshots),
    );
    write(
      join(folder, `agent-prompts${suffix}.md`),
      buildAgentPrompts(analysis, findings, [], language),
    );
  }
}

/** Copia de la página de ejemplo con dos problemas más: la «versión anterior» de la comparación. */
function previousVersion(): string {
  const folder = mkdtempSync(join(tmpdir(), "horno-anterior-"));
  cpSync(EXAMPLE, folder, { recursive: true });
  const page = join(folder, "index.html");
  const html = readFileSync(page, "utf8");
  const older = html
    .replace('<html lang="es">', "<html>")
    .replace("<title>Horno Aurora, pan de masa madre</title>", "<title></title>");
  if (!older.includes("<html>") || !older.includes("<title></title>")) {
    throw new Error("La página de ejemplo ha cambiado: revisa previousVersion().");
  }
  writeFileSync(page, older);
  return folder;
}

async function main(): Promise<void> {
  rmSync(OUT, { recursive: true, force: true });
  const now = new Date().toISOString();

  // La página antes y después de arreglar dos problemas: la comparación enseña un avance real.
  const before = previousVersion();
  const first = await runAudit(options, { capture: true, demoSiteRoot: before });
  rmSync(before, { recursive: true, force: true });
  const second = await runAudit(options, { capture: true, demoSiteRoot: EXAMPLE });
  // El historial va del más reciente al más antiguo, como en la API.
  const ordered = [second, first];

  for (const run of ordered) {
    writeAnalysis(run, now);
  }

  const analyses: Analysis[] = ordered.map((run) => analysisSchema.parse(run.analysis));
  writeJson(
    join(OUT, "analyses.json"),
    listAnalysesResponseSchema.parse({
      items: analyses,
      total: analyses.length,
      limit: 20,
      offset: 0,
    }),
  );

  // Comparación en los dos sentidos: la interfaz deja elegir cualquier orden.
  for (const base of ordered) {
    for (const target of ordered) {
      if (base === target) {
        continue;
      }
      const result = compareAnalyses(
        base.analysis,
        target.analysis,
        base.findings,
        target.findings,
      );
      const name = `${base.analysis.id}__${target.analysis.id}.json`;
      writeJson(join(OUT, "compare", name), result);
    }
  }

  console.log(`Snapshot generado en ${OUT} con ${String(ordered.length)} revisiones.`);
}

void main();
