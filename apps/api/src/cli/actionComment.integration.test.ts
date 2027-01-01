import { execFile } from "node:child_process";
import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterEach, beforeEach, expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("../../../../scripts/action-comment.sh", import.meta.url));

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "pink-bridge-comment-"));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

/** Ejecuta el script con un `gh` falso que anota cómo lo llaman. `list` es lo que hace al listar. */
async function comment(list: string) {
  const file = join(folder, "comentario.md");
  const calls = join(folder, "calls");
  await writeFile(file, "<!-- pink-bridge https://ejemplo.com/ -->\nHola\n", "utf8");
  await writeFile(
    join(folder, "gh"),
    `#!/usr/bin/env bash\necho "$*" >>"${calls}"\ncase "$*" in *--paginate*) ${list} ;; esac\n`,
    "utf8",
  );
  await chmod(join(folder, "gh"), 0o755);
  const { stdout } = await promisify(execFile)("bash", [SCRIPT], {
    env: {
      PATH: `${folder}:${process.env.PATH ?? ""}`,
      GITHUB_REPOSITORY: "ana/web",
      PB_PULL_REQUEST: "7",
      PB_COMMENT_FILE: file,
      PB_COMMIT: "abc123",
    },
  });
  return { stdout, calls: await readFile(calls, "utf8"), body: await readFile(file, "utf8") };
}

it("la primera vez crea el comentario, con el commit revisado al pie", async () => {
  const result = await comment("true");
  expect(result.calls).toContain("--method POST repos/ana/web/issues/7/comments");
  expect(result.calls).not.toContain("PATCH");
  expect(result.body).toContain("<sub>abc123</sub>");
});

it("si ya había comentado, actualiza ese comentario y no añade otro", async () => {
  const result = await comment("echo 42");
  expect(result.calls).toContain("--method PATCH repos/ana/web/issues/comments/42");
  expect(result.calls).not.toContain("POST");
});

it("sin permiso avisa, no publica nada y no hace fallar el trabajo", async () => {
  const result = await comment("exit 1");
  expect(result.stdout).toContain("::warning");
  expect(result.calls).not.toContain("--method");
});
