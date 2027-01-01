#!/usr/bin/env bash
# Traduce las entradas de la GitHub Action (variables PB_*) a opciones del CLI.
# Publica el resumen en la ejecución y conserva el código de salida del CLI.
set -uo pipefail

workspace="${GITHUB_WORKSPACE:-$PWD}"
action_path="${GITHUB_ACTION_PATH:-$(cd "$(dirname "$0")/.." && pwd)}"

# El CLI se ejecuta desde la carpeta de la Action: las rutas del usuario deben ser absolutas.
absolute() {
  case "$1" in
    /*) printf '%s' "$1" ;;
    *) printf '%s/%s' "$workspace" "$1" ;;
  esac
}

args=(audit)
if [ "${PB_DEMO_SITE:-false}" = "true" ]; then
  args+=(--demo-site)
else
  args+=(--max-pages "${PB_MAX_PAGES:-1}")
fi
args+=(--min-impact "${PB_MIN_IMPACT:-serious}" --lang "${PB_LANGUAGE:-en}")

if [ -n "${PB_BASELINE:-}" ]; then
  args+=(--baseline "$(absolute "$PB_BASELINE")" --fail-on-new)
fi
if [ -n "${PB_WRITE_BASELINE:-}" ]; then
  target="$(absolute "$PB_WRITE_BASELINE")"
  mkdir -p "$(dirname "$target")"
  args+=(--write-baseline "$target")
fi
report="$(absolute "${PB_REPORT:-pink-bridge-report}")"
args+=(--report "$report")

# El comentario va a la carpeta temporal del runner; se borra antes para no publicar uno anterior.
comment=""
if [ "${PB_COMMENT:-false}" = "true" ]; then
  if [ -n "${PB_BASELINE:-}" ]; then
    comment="${RUNNER_TEMP:-${TMPDIR:-/tmp}}/pink-bridge-comment.md"
    rm -f "$comment"
    args+=(--comment "$comment")
  else
    echo "::warning title=Pink Bridge::No comment: it needs a baseline to compare with."
  fi
fi

# La dirección va al final y tras «--»: un valor que empiece por «-» no se lee como opción.
if [ -n "${PB_URL:-}" ]; then
  args+=(-- "$PB_URL")
fi

output="$(cd "$action_path" && node_modules/.bin/tsx apps/api/src/cli/main.ts "${args[@]}" 2>&1)"
code=$?
printf '%s\n' "$output"

if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  {
    printf '## Pink Bridge\n\n'
    printf '%s\n' "$output" | sed 's/^/    /'
    printf '\n'
  } >>"$GITHUB_STEP_SUMMARY"
fi
if [ -n "${GITHUB_OUTPUT:-}" ]; then
  printf 'report=%s\nexit-code=%s\n' "$report" "$code" >>"$GITHUB_OUTPUT"
  # Si la auditoría no terminó no hay archivo, y entonces no se comenta nada.
  if [ -n "$comment" ] && [ -s "$comment" ]; then
    printf 'comment=%s\n' "$comment" >>"$GITHUB_OUTPUT"
  fi
fi
exit "$code"
