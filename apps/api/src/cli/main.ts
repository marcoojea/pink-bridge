import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { errorMessageFor } from "@pink-bridge/shared";
import { AnalysisInputError } from "../analyzer/urlPolicy.js";
import { buildReport, renderReportHtml, renderReportJson } from "../reports/report.js";
import { CLI_USAGE, parseCliArgs, requestedLanguage, UsageError } from "./args.js";
import { AuditFailedError, auditTarget, runAudit } from "./audit.js";
import { readBaseline, toBaseline, writeBaseline } from "./baseline.js";
import { assertComparable, compareWithBaseline } from "./gate.js";
import { formatAuditLines, formatComment } from "./format.js";
import { LocalizedError } from "./localizedError.js";

/** Códigos de salida estables: el pipeline puede distinguir fallo de la herramienta y fallo de calidad. */
export const EXIT = {
  ok: 0,
  newFindings: 1,
  usage: 2,
  failed: 3,
} as const;

const MAIN_TEXTS = {
  es: {
    failed: (message: string, code: string) =>
      `La auditoría no se pudo completar: ${message} (código ${code}).`,
    unexpected: "Error inesperado al ejecutar la auditoría.",
  },
  en: {
    failed: (message: string, code: string) =>
      `The audit could not be completed: ${message} (code ${code}).`,
    unexpected: "Unexpected error while running the audit.",
  },
} as const;

/**
 * Punto de entrada del CLI. Devuelve el código de salida en vez de terminar el proceso,
 * para poder probarlo. La salida normal va a `out`; los errores, a `err`.
 */
export async function main(
  argv: readonly string[],
  out: (line: string) => void = (line) => {
    console.log(line);
  },
  err: (line: string) => void = (line) => {
    console.error(line);
  },
): Promise<number> {
  let command: ReturnType<typeof parseCliArgs>;
  try {
    command = parseCliArgs(argv);
  } catch (error) {
    if (error instanceof UsageError) {
      const language = requestedLanguage(argv);
      err(error.messageIn(language));
      err(CLI_USAGE[language]);
      return EXIT.usage;
    }
    throw error;
  }
  if (command.kind === "help") {
    out(CLI_USAGE[command.language]);
    return EXIT.ok;
  }

  const options = command.options;
  const { language } = options;
  const texts = MAIN_TEXTS[language];
  try {
    const baseline =
      options.baseline !== undefined ? await readBaseline(options.baseline) : undefined;

    // Se valida antes de auditar: una línea base de otra dirección no debe gastar un navegador.
    if (baseline !== undefined) {
      assertComparable(baseline, auditTarget(options));
    }
    const run = await runAudit(options);
    const comparison =
      baseline !== undefined
        ? compareWithBaseline(baseline, run.findings, {
            includeReview: options.includeReview,
            minImpact: options.minImpact,
          })
        : undefined;

    if (options.writeBaseline !== undefined) {
      await writeBaseline(
        options.writeBaseline,
        toBaseline({
          url: run.analysis.normalizedUrl,
          mode: run.mode,
          axeVersion: run.analysis.axeVersion,
          createdAt: run.analysis.createdAt,
          findings: run.findings,
        }),
      );
    }

    if (options.report !== undefined) {
      const folder = resolve(options.report);
      await mkdir(folder, { recursive: true });
      const model = buildReport(run.analysis, run.findings, [], new Date().toISOString(), language);
      await writeFile(join(folder, "report.html"), renderReportHtml(model, run.findings), "utf8");
      await writeFile(join(folder, "report.json"), renderReportJson(model), "utf8");
    }

    if (options.comment !== undefined && comparison !== undefined) {
      await writeFile(resolve(options.comment), formatComment(run, comparison, options), "utf8");
    }

    for (const line of formatAuditLines(run, comparison, {
      failOnNew: options.failOnNew,
      minImpact: options.minImpact,
      language,
    })) {
      out(line);
    }

    const blocking = comparison?.blocking.length ?? 0;
    return options.failOnNew && blocking > 0 ? EXIT.newFindings : EXIT.ok;
  } catch (error) {
    if (error instanceof LocalizedError) {
      err(error.messageIn(language));
      return EXIT.usage;
    }
    if (error instanceof AnalysisInputError) {
      err(errorMessageFor(error.code, error.message, language));
      return EXIT.usage;
    }
    if (error instanceof AuditFailedError) {
      err(texts.failed(errorMessageFor(error.code, error.message, language), error.code));
      return EXIT.failed;
    }
    // Cualquier otro error es de la herramienta, nunca «sin incidencias».
    err(texts.unexpected);
    return EXIT.failed;
  }
}

const isEntryPoint =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntryPoint) {
  void main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
