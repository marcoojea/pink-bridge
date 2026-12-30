#!/usr/bin/env bash
# Publica Pink Bridge en Google Cloud Run. Pensado para pegar en Cloud Shell (https://shell.cloud.google.com):
#
#   git clone https://github.com/marcoojea/pink-bridge; bash pink-bridge/deploy/google-cloud.sh
#
# Repetirlo actualiza el servicio. Explicado paso a paso en docs/publicar.md.
set -euo pipefail

SERVICE=pink-bridge
REGION="${REGION:-europe-southwest1}" # Madrid
IMAGES=cloud-run-source-deploy        # Carpeta de imágenes que crea Cloud Run al compilar.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

fail() {
  printf '\n%s\n' "$1" >&2
  exit 1
}

PROJECT="$(gcloud config get-value project 2>/dev/null || true)"
if [ -z "$PROJECT" ] || [ "$PROJECT" = "(unset)" ]; then
  fail "Primero elige tu proyecto:  gcloud config set project ID_DEL_PROYECTO"
fi
BILLING="$(gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)' 2>/dev/null || true)"
if [ "$BILLING" != "True" ]; then
  fail "El proyecto «$PROJECT» no tiene facturación. Actívala en https://console.cloud.google.com/billing/linkedaccount?project=$PROJECT y repite."
fi

echo "1/4 · Activando lo necesario en «$PROJECT»"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com --quiet
# En proyectos nuevos, la cuenta con la que Google compila no puede publicar en Cloud Run hasta que se le da este papel.
NUMBER="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')"
gcloud projects add-iam-policy-binding "$PROJECT" --condition=None --quiet \
  --member "serviceAccount:$NUMBER-compute@developer.gserviceaccount.com" --role roles/run.builder >/dev/null

echo "2/4 · Compilando y publicando. Tarda varios minutos."
# Una sola copia como máximo: los límites diarios y las revisiones viven en su memoria, y así el gasto
# tiene techo. Sin visitas no hay ninguna encendida. Chromium necesita gen2 para su propio aislamiento.
gcloud run deploy "$SERVICE" --source "$ROOT" --region "$REGION" --quiet \
  --allow-unauthenticated --execution-environment gen2 \
  --memory 4Gi --cpu 2 --concurrency 40 --min-instances 0 --max-instances 1 --timeout 120

echo "3/4 · Dejando solo la última imagen, para no pagar almacenamiento"
POLICY="$(mktemp)"
trap 'rm -f "$POLICY"' EXIT
cat >"$POLICY" <<'JSON'
[
  { "name": "ultima", "action": { "type": "Keep" }, "mostRecentVersions": { "keepCount": 1 } },
  { "name": "resto", "action": { "type": "Delete" }, "condition": { "tagState": "any", "olderThan": "1d" } }
]
JSON
gcloud artifacts repositories set-cleanup-policies "$IMAGES" --location "$REGION" \
  --policy "$POLICY" --no-dry-run --quiet >/dev/null ||
  echo "No se pudo programar la limpieza. El servicio funciona igual."

echo "4/4 · Probando con el sitio de ejemplo"
URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --format='value(status.url)')"
ID="$(curl -fsS -X POST "$URL/api/analyses" -H 'content-type: application/json' \
  -d "{\"target\":\"demo\",\"submissionToken\":\"$(cat /proc/sys/kernel/random/uuid)\"}" | jq -r .id)"
STATUS=queued
for _ in $(seq 1 6); do
  STATUS="$(curl -fsS "$URL/api/analyses/$ID?wait=1" | jq -r .status)"
  case "$STATUS" in completed | failed) break ;; esac
done
if [ "$STATUS" != "completed" ]; then
  curl -fsS "$URL/api/analyses/$ID" | jq '{status, stage, errorCode, errorMessage}' >&2
  fail "Está publicado en $URL, pero la revisión de prueba no terminó bien. Copia lo de arriba para poder arreglarlo."
fi

printf '\nListo. Tu Pink Bridge está en:\n\n  %s\n\n' "$URL"
