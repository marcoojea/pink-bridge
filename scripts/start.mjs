// Arranca Pink Bridge entero con una orden: instala lo que falte, compila, sirve y abre el navegador.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = process.env.PORT ?? "4310";
const URL_LOCAL = `http://127.0.0.1:${PORT}`;
const STAMP = join(ROOT, "data", "arranque.txt");
const windows = process.platform === "win32";

function run(command, args) {
  execFileSync(command, args, {
    cwd: ROOT,
    stdio: ["ignore", "inherit", "inherit"],
    shell: windows,
  });
}

/** Qué versión del código está compilada. Vacío si hay cambios sin guardar: entonces se compila siempre. */
function codeVersion() {
  try {
    const git = (...args) =>
      execFileSync("git", args, { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"] })
        .toString()
        .trim();
    return git("status", "--porcelain") === "" ? git("rev-parse", "HEAD") : "";
  } catch {
    return "";
  }
}

async function isPinkBridge() {
  try {
    const response = await fetch(`${URL_LOCAL}/api/health`);
    return (await response.json()).service === "pink-bridge-api";
  } catch {
    return false;
  }
}

function openBrowser() {
  if (process.env.PINK_BRIDGE_NO_OPEN === "1") {
    return;
  }
  const [command, args] = windows
    ? ["cmd", ["/c", "start", "", URL_LOCAL]]
    : [process.platform === "darwin" ? "open" : "xdg-open", [URL_LOCAL]];
  spawn(command, args, { stdio: "ignore", detached: true })
    .on("error", () => undefined)
    .unref();
}

if (Number(process.versions.node.split(".")[0]) < 24) {
  console.error(
    `Hace falta Node 24 y tienes la ${process.versions.node}. Descárgalo en https://nodejs.org/es/download`,
  );
  process.exit(1);
}

if (await isPinkBridge()) {
  console.log(`Pink Bridge ya estaba en marcha: ${URL_LOCAL}`);
  openBrowser();
  process.exit(0);
}

const version = codeVersion();
const ready =
  version !== "" &&
  existsSync(STAMP) &&
  readFileSync(STAMP, "utf8") === version &&
  existsSync(join(ROOT, "apps/api/dist/server.js")) &&
  existsSync(join(ROOT, "apps/web/dist/index.html"));
if (!ready) {
  try {
    console.log("Preparando Pink Bridge. La primera vez tarda unos minutos.\n");
    run("npm", ["ci", "--no-audit", "--no-fund"]);
    run("npx", ["playwright", "install", "chromium"]);
    run("npm", ["run", "build"]);
  } catch {
    console.error("\nNo se ha podido preparar. El motivo está justo encima.");
    process.exit(1);
  }
  mkdirSync(dirname(STAMP), { recursive: true });
  writeFileSync(STAMP, version);
}

const server = spawn(process.execPath, ["apps/api/dist/server.js"], {
  cwd: ROOT,
  // Los registros normales no le dicen nada a quien solo quiere usarlo; los errores sí se ven.
  stdio: ["ignore", process.env.PINK_BRIDGE_LOGS === "1" ? "inherit" : "ignore", "inherit"],
  env: {
    ...process.env,
    PORT,
    HOST: "127.0.0.1",
    PINK_BRIDGE_WEB_ROOT: join(ROOT, "apps/web/dist"),
    PINK_BRIDGE_ENABLE_DEMO: "1",
  },
});
let stopping = false;
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    stopping = true;
    server.kill("SIGTERM");
  });
}
server.on("exit", (code) => {
  if (!stopping) {
    console.error(
      `Pink Bridge se ha cerrado. Si otro programa usa el puerto ${PORT}, prueba con PORT=4311 npm start`,
    );
  }
  process.exit(stopping ? 0 : (code ?? 1));
});

for (let attempt = 0; attempt < 60 && !(await isPinkBridge()); attempt += 1) {
  await new Promise((resolve) => setTimeout(resolve, 250));
}
if (await isPinkBridge()) {
  console.log(`\nPink Bridge está en marcha: ${URL_LOCAL}`);
  console.log("Para cerrarlo, cierra esta ventana o pulsa Control + C.\n");
  openBrowser();
}
