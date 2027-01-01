import { parseArgs } from "node:util";
import {
  DEFAULT_LANGUAGE,
  IMPACTS,
  LANGUAGES,
  languageSchema,
  type Impact,
  type Language,
} from "@pink-bridge/shared";
import { LocalizedError } from "./localizedError.js";

/** Error de uso: la orden está mal escrita o le faltan datos. Sale con código 2. */
export class UsageError extends LocalizedError {
  constructor(message: string, english: string) {
    super(message, english);
    this.name = "UsageError";
  }
}

export interface AuditCliOptions {
  /** Dirección a auditar. Vacía solo con --demo-site. */
  readonly url: string;
  /** Línea base que se lee para comparar. */
  readonly baseline?: string;
  /** Línea base que se escribe con el resultado actual (p. ej. para regenerarla en una rama). */
  readonly writeBaseline?: string;
  /** Sale con código 1 si aparecen nuevas incidencias por encima del umbral. */
  readonly failOnNew: boolean;
  readonly minImpact: Impact;
  /** Incluye las comprobaciones de revisión manual en la comparación. */
  readonly includeReview: boolean;
  /** Carpeta donde se escriben report.html y report.json. */
  readonly report?: string;
  /** Archivo Markdown con lo nuevo y lo resuelto, listo para comentarlo en un pull request. */
  readonly comment?: string;
  /** 1 audita una página; más de 1, recorre el mismo sitio (hasta 10). */
  readonly maxPages: number;
  /** Pausa entre lotes de páginas. Limita la tasa de peticiones al sitio auditado. */
  readonly pauseMs: number;
  /** Audita el sitio de demostración incluido en el repositorio, sin red. */
  readonly demoSite: boolean;
  /** Idioma de la salida y de los informes. La línea base no cambia con el idioma. */
  readonly language: Language;
}

export type ParsedCommand =
  | { readonly kind: "help"; readonly language: Language }
  | { readonly kind: "audit"; readonly options: AuditCliOptions };

export const CLI_USAGE: Readonly<Record<Language, string>> = {
  es: `Uso:
  npm run cli -- audit <url> [opciones]
  npm run cli -- audit --demo-site [opciones]

Opciones:
  --baseline <archivo.json>       Compara con esta línea base.
  --write-baseline <archivo.json> Guarda el resultado como nueva línea base.
  --fail-on-new                   Sale con código 1 si hay nuevas incidencias.
  --min-impact <gravedad>         critical | serious | moderate | minor (por defecto: serious).
  --include-review                Incluye las comprobaciones de revisión manual.
  --report <carpeta>              Escribe report.html y report.json en la carpeta.
  --comment <archivo.md>          Escribe lo nuevo y lo resuelto, para un pull request.
  --max-pages <1-10>              Páginas del mismo sitio a revisar (por defecto: 1).
  --pause-ms <0-10000>            Pausa entre páginas en milisegundos (por defecto: 500).
  --lang <es|en>                  Idioma de la salida y de los informes (por defecto: es).
  --demo-site                     Audita el sitio de demostración, sin red.
  -h, --help                      Muestra esta ayuda.

Códigos de salida: 0 correcto, 1 nuevas incidencias con --fail-on-new,
2 uso o línea base no válida, 3 la auditoría no se pudo completar.`,
  en: `Usage:
  npm run cli -- audit <url> [options]
  npm run cli -- audit --demo-site [options]

Options:
  --baseline <file.json>          Compare with this baseline.
  --write-baseline <file.json>    Save the result as a new baseline.
  --fail-on-new                   Exit with code 1 if there are new issues.
  --min-impact <severity>         critical | serious | moderate | minor (default: serious).
  --include-review                Include the manual review checks.
  --report <folder>               Write report.html and report.json to the folder.
  --comment <file.md>             Write what is new and resolved, for a pull request.
  --max-pages <1-10>              Pages of the same site to audit (default: 1).
  --pause-ms <0-10000>            Pause between pages in milliseconds (default: 500).
  --lang <es|en>                  Language of the output and the reports (default: es).
  --demo-site                     Audit the demo site, without network access.
  -h, --help                      Show this help.

Exit codes: 0 success, 1 new issues with --fail-on-new,
2 wrong usage or baseline, 3 the audit could not be completed.`,
};

const DEFAULT_PAUSE_MS = 500;
const DEMO_SITE_PAGES = 5;
const MAX_PAGES = 10;
const MAX_PAUSE_MS = 10_000;

function integerOption(
  value: string | undefined,
  name: string,
  min: number,
  max: number,
  fallback: number,
): number {
  if (value === undefined) {
    return fallback;
  }
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new UsageError(
      `${name} debe ser un entero entre ${String(min)} y ${String(max)}.`,
      `${name} must be an integer between ${String(min)} and ${String(max)}.`,
    );
  }
  return number;
}

function impactOption(value: string | undefined): Impact {
  if (value === undefined) {
    return "serious";
  }
  if (!(IMPACTS as readonly string[]).includes(value)) {
    throw new UsageError(
      `--min-impact debe ser uno de: ${IMPACTS.join(", ")}.`,
      `--min-impact must be one of: ${IMPACTS.join(", ")}.`,
    );
  }
  return value as Impact;
}

function languageOption(value: string | undefined): Language {
  const parsed = languageSchema.safeParse(value ?? DEFAULT_LANGUAGE);
  if (!parsed.success) {
    throw new UsageError(
      `--lang debe ser uno de: ${LANGUAGES.join(", ")}.`,
      `--lang must be one of: ${LANGUAGES.join(", ")}.`,
    );
  }
  return parsed.data;
}

/** Idioma pedido aunque el resto de la orden esté mal escrita: también los errores de uso salen en él. */
export function requestedLanguage(argv: readonly string[]): Language {
  const position = argv.indexOf("--lang");
  const inline = argv.find((arg) => arg.startsWith("--lang="))?.slice("--lang=".length);
  const parsed = languageSchema.safeParse(position === -1 ? inline : argv[position + 1]);
  return parsed.success ? parsed.data : DEFAULT_LANGUAGE;
}

/** Interpreta la línea de órdenes. Nunca lee el entorno: todo lo que cambia el comportamiento va explícito. */
export function parseCliArgs(argv: readonly string[]): ParsedCommand {
  let parsed;
  try {
    parsed = parseArgs({ args: [...argv], options: OPTIONS, allowPositionals: true, strict: true });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "";
    throw new UsageError(reason || "Opciones no válidas.", reason || "Invalid options.");
  }
  const { values, positionals } = parsed;

  if (values.help === true || positionals.length === 0) {
    if (values.help === true) {
      return { kind: "help", language: languageOption(values.lang) };
    }
    throw new UsageError("Falta el comando. Usa «audit».", 'Missing command. Use "audit".');
  }
  const [command, url, ...extra] = positionals;
  if (command !== "audit") {
    throw new UsageError(
      `Comando desconocido: ${command ?? ""}. El único comando es «audit».`,
      `Unknown command: ${command ?? ""}. The only command is "audit".`,
    );
  }
  if (extra.length > 0) {
    throw new UsageError("Demasiados argumentos posicionales.", "Too many positional arguments.");
  }

  const demoSite = values["demo-site"] === true;
  if (!demoSite && (url === undefined || url.length === 0)) {
    throw new UsageError("Falta la dirección a auditar.", "Missing the address to audit.");
  }
  if (demoSite && url !== undefined) {
    throw new UsageError(
      "Con --demo-site no se indica dirección.",
      "--demo-site does not take an address.",
    );
  }

  const maxPages = integerOption(
    values["max-pages"],
    "--max-pages",
    1,
    MAX_PAGES,
    demoSite ? DEMO_SITE_PAGES : 1,
  );
  const pauseMs = integerOption(
    values["pause-ms"],
    "--pause-ms",
    0,
    MAX_PAUSE_MS,
    DEFAULT_PAUSE_MS,
  );
  const language = languageOption(values.lang);
  const minImpact = impactOption(values["min-impact"]);

  if (values["fail-on-new"] === true && values.baseline === undefined) {
    throw new UsageError(
      "--fail-on-new necesita una línea base con --baseline.",
      "--fail-on-new needs a baseline, set with --baseline.",
    );
  }
  if (values.comment !== undefined && values.baseline === undefined) {
    throw new UsageError(
      "--comment necesita una línea base con --baseline.",
      "--comment needs a baseline, set with --baseline.",
    );
  }

  return {
    kind: "audit",
    options: {
      url: url ?? "",
      ...(values.baseline !== undefined ? { baseline: values.baseline } : {}),
      ...(values["write-baseline"] !== undefined
        ? { writeBaseline: values["write-baseline"] }
        : {}),
      failOnNew: values["fail-on-new"] === true,
      minImpact,
      includeReview: values["include-review"] === true,
      ...(values.report !== undefined ? { report: values.report } : {}),
      ...(values.comment !== undefined ? { comment: values.comment } : {}),
      maxPages,
      pauseMs,
      demoSite,
      language,
    },
  };
}

const OPTIONS = {
  baseline: { type: "string" },
  "write-baseline": { type: "string" },
  "fail-on-new": { type: "boolean" },
  "min-impact": { type: "string" },
  "include-review": { type: "boolean" },
  report: { type: "string" },
  comment: { type: "string" },
  "max-pages": { type: "string" },
  "pause-ms": { type: "string" },
  lang: { type: "string" },
  "demo-site": { type: "boolean" },
  help: { type: "boolean", short: "h" },
} as const;
