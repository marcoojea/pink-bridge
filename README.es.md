# Pink Bridge

[![CI](https://github.com/marcoojea/pink-bridge/actions/workflows/ci.yml/badge.svg)](https://github.com/marcoojea/pink-bridge/actions/workflows/ci.yml) [![Auditoría de accesibilidad](https://github.com/marcoojea/pink-bridge/actions/workflows/a11y-demo.yml/badge.svg)](https://github.com/marcoojea/pink-bridge/actions/workflows/a11y-demo.yml) [![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue)](LICENSE)

[English version](README.md)

**Evita que lleguen problemas de accesibilidad nuevos a tu web, aunque todavía no puedas arreglar los antiguos.**

Pink Bridge audita una página o un sitio pequeño en un navegador real y lo compara con una línea base guardada. Tu pull request falla solo si añade un problema grave nuevo. Los que ya tenías siguen en la lista, sin bloquear a nadie.

**[Prueba la demo](https://marcoojea.github.io/pink-bridge/?lang=es)** (solo lectura, datos de ejemplo) · [Informe de ejemplo](https://marcoojea.github.io/pink-bridge/demo/analyses/8b03143f-5222-4fe3-a061-81ac18f35351/report-images.html)

![Captura de una página con los problemas numerados y, al lado, la lista: un botón que no dice para qué sirve y una imagen sin descripción](docs/img/es-problemas.png)

## En tu CI

Crea `.github/workflows/accesibilidad.yml` y cambia la dirección:

```yaml
name: Accesibilidad
on: [pull_request, workflow_dispatch]

permissions:
  contents: read

jobs:
  auditoria:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: marcoojea/pink-bridge@v0.1.0
        with:
          url: https://preproduccion.tu-web.example
          language: es
          write-baseline: pink-bridge-report/baseline.json
      - uses: actions/upload-artifact@v7
        if: always()
        with:
          name: informe-accesibilidad
          path: pink-bridge-report
```

1. Ejecútalo una vez. Descarga el artefacto `informe-accesibilidad` y sube su `baseline.json` a tu repositorio como `.github/a11y/baseline.json`.
2. Cambia la línea de `write-baseline` por `baseline: .github/a11y/baseline.json`.

Desde ese momento, el trabajo falla cuando aparece un problema nuevo grave o crítico. El resumen sale en la propia ejecución y el informe HTML completo, en el artefacto.

| Entrada          | Qué hace                                                              | Por defecto          |
| ---------------- | --------------------------------------------------------------------- | -------------------- |
| `url`            | Página pública que se audita                                          |                      |
| `baseline`       | Línea base con la que comparar. Falla si hay incidencias nuevas       |                      |
| `write-baseline` | Guarda el resultado actual como línea base                            |                      |
| `min-impact`     | Gravedad que hace fallar: `critical`, `serious`, `moderate`, `minor`  | `serious`            |
| `max-pages`      | Páginas del mismo sitio, de 1 a 10                                    | `1`                  |
| `report`         | Carpeta para `report.html` y `report.json`                            | `pink-bridge-report` |
| `language`       | `en` o `es`                                                           | `en`                 |
| `comment`        | Con `true`, comenta en el pull request (no está en `v0.2.0` ni antes) | `false`              |

Con `comment: true` y una línea base, Pink Bridge deja un comentario en el pull request con los problemas nuevos y los que ya no están, y lo actualiza en cada subida. El trabajo necesita `pull-requests: write` en `permissions`. En los pull requests que vienen de un fork no comenta, porque GitHub les da un token de solo lectura.

## En tu ordenador

Con [Node 24](https://nodejs.org/es/download) instalado:

```bash
git clone https://github.com/marcoojea/pink-bridge.git
cd pink-bridge
npm start
```

Se abre en el navegador, escribes la dirección de tu web y listo. En un Mac, las siguientes veces basta con hacer doble clic en `Pink Bridge.command`. La primera vez tarda unos minutos, porque descarga el navegador con el que revisa.

Con Docker:

```bash
git clone https://github.com/marcoojea/pink-bridge.git
cd pink-bridge
docker compose up --build   # http://127.0.0.1:8080
```

O solo desde la terminal:

```bash
npm ci && npm run build:shared && npx playwright install chromium
npm run cli -- audit https://ejemplo.com --report mi-informe
```

## Qué te da

- **Lenguaje sencillo.** Cada problema dice qué significa, dónde está y cómo arreglarlo, en español o en inglés.
- **Tres tamaños de pantalla.** Al auditar un sitio, revisa cada página en móvil, tablet y escritorio.
- **Más que axe-core.** Al auditar un sitio, busca también enlaces rotos, recursos que fallan y errores de consola. Nunca rellena ni envía formularios.
- **Dos listas honestas.** Lo que la herramienta puede demostrar va separado de lo que tiene que revisar una persona.
- **Instrucciones para un asistente de programación.** Exporta los problemas para Claude Code o Codex, con el texto de la página marcado como dato no confiable.

## Accesible por dentro

La interfaz se prueba con las reglas WCAG 2.2 AA de axe-core en cada cambio, en claro, en oscuro y a 320 px, y sus recorridos principales se prueban solo con el teclado. El autor también la ha recorrido con VoiceOver sin encontrar problemas. Todavía no la han probado personas que usan lector de pantalla a diario.

## Qué no hace

- No certifica que una web cumpla WCAG. Las pruebas automáticas solo encuentran una parte de los problemas.
- Solo audita páginas públicas: sin inicio de sesión, `localhost` ni redes privadas. Es a propósito, y [protege frente a SSRF](docs/referencia.md#seguridad).
- «Resuelto» significa que el problema ya no aparece, no que alguien haya comprobado el arreglo.
- La interfaz web es para uso local o interno. Tiene un token de acceso opcional, pero no cuentas de usuario.

## Cómo está hecho

TypeScript estricto en un monorepo: React 19 y Vite, Fastify 5, SQLite, Zod como contrato compartido, Playwright y axe-core. Cada pull request pasa pruebas unitarias, de integración y de extremo a extremo.

- [Referencia técnica](docs/referencia.md): configuración, API, seguridad y límites
- [Qué falla a propósito la página de demostración](docs/fixture-catalog.md)
- [Probar con VoiceOver](docs/prueba-voiceover.md)
- [Contribuir](CONTRIBUTING.md) · [Política de seguridad](SECURITY.md) · [Registro de cambios](CHANGELOG.md) · [Licencia MIT](LICENSE)
