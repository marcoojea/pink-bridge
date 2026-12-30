# Boceto aprobado y contrato de capturas

Rama de consulta: no se fusiona. Los `.dc.html` son el boceto aprobado por Marco. Manda su aspecto, sus textos y su orden, no su sintaxis (`sc-for`, `dc-import`, estilos en línea).

## Datos que da la API (rama `feat/capturas-api`)

- `AffectedNode.box?: { x, y, width, height }`: posición en px CSS desde la esquina superior izquierda del documento. Puede faltar.
- `Screenshot`: `{ index, pageUrl, viewport: "mobile" | "tablet" | "desktop", width, height }`, en px CSS. La captura se corta a 6000 px de alto: una caja puede quedar fuera.
- `GET /api/analyses/:id/screenshots` → `{ items: Screenshot[] }` (vacío si no hay capturas).
- `GET /api/analyses/:id/screenshots/:index` → `image/jpeg`.
- `DELETE /api/analyses/:id/screenshots` → `204`. Borra las capturas de esa revisión.
- `POST /api/analyses` admite `screenshots?: boolean` (por defecto `true`).
- Con `PINK_BRIDGE_TOKEN`, la imagen exige la cabecera `Authorization`: pídela con `fetch` y usa una URL de objeto (libérala al desmontar). `<img src>` directo no sirve.
- Demo estática: `demo/analyses/<id>/screenshots.json` y `demo/analyses/<id>/screenshots/<index>.jpg`.
- Una incidencia casa con su captura por `viewport ?? "desktop"` y por `pageUrl` (si falta, la única que haya).
- Tipos y esquemas en `@pink-bridge/shared`: `screenshotSchema`, `listScreenshotsResponseSchema`, `Screenshot`, `Box`.
