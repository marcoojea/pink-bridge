#!/usr/bin/env bash
# Publica el comentario de la GitHub Action en el pull request, o actualiza el que ya puso.
# Nunca cambia el resultado de la auditoría: si no puede comentar, avisa y sale con 0.
set -uo pipefail

warn() {
  echo "::warning title=Pink Bridge::Could not comment on the pull request. Check that the job has the pull-requests: write permission. Pull requests from forks are read-only."
  exit 0
}

comments="repos/$GITHUB_REPOSITORY/issues/$PB_PULL_REQUEST/comments"
PB_MARKER="$(head -n 1 "$PB_COMMENT_FILE")"
export PB_MARKER
printf '\n<sub>%s</sub>\n' "${PB_COMMIT:-}" >>"$PB_COMMENT_FILE"

# Solo cuenta el comentario del propio bot: cualquiera puede escribir el marcador en el suyo.
ids="$(gh api --paginate "$comments" --jq \
  '.[] | select(.user.login == "github-actions[bot]" and (.body | startswith(env.PB_MARKER))) | .id')" || warn
id="$(printf '%s\n' "$ids" | head -n 1)"

if [ -n "$id" ]; then
  gh api --method PATCH "repos/$GITHUB_REPOSITORY/issues/comments/$id" -F "body=@$PB_COMMENT_FILE" --jq .html_url || warn
else
  gh api --method POST "$comments" -F "body=@$PB_COMMENT_FILE" --jq .html_url || warn
fi
