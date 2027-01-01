# Referencia técnica

Detalle de instalación, configuración, API, seguridad y límites. Para empezar, lee antes el [README](../README.es.md).

Plataforma de auditoría de accesibilidad web y generación de informes QA. Analiza una URL en un navegador aislado con axe-core, separa las incidencias automáticas de las comprobaciones que requieren revisión manual, guarda cada ejecución y permite revisar, exportar y comparar.

> **Alcance actual:** una URL o un sitio acotado por `maxPages` en el mismo dominio. Sin autenticación ni cuotas: es una herramienta de uso local o interno. Ver [Limitaciones](#limitaciones-y-riesgos-residuales).

## Funcionalidades

- Validación de la URL (http/https, sin credenciales, puertos permitidos, sin tokens en la query).
- Análisis con Chromium y axe-core con progreso por etapas reales.
- Resultados con resumen, filtros combinables (tipo, gravedad, regla) y detalle con selectores y fragmentos HTML saneados.
- Estados de revisión humana (pendiente, revisada, aceptada, corregida) guardados aparte de los resultados.
- Revisión guiada de los 55 criterios A y AA de WCAG 2.2. El resultado de cada uno lo decide una persona; si no se ha mirado, queda «sin comprobar».
- Informes descargables en JSON y HTML, generados desde el mismo modelo.
- Histórico persistente en SQLite. Repetir un análisis crea otro nuevo y no sobrescribe el anterior.
- Comparación de dos análisis completados de la misma URL: nuevas, resueltas y persistentes.
- Recorrido de sitio: hasta 50 páginas del mismo dominio (enlaces y `/sitemap.xml`), cada una en móvil (390), tablet (768) y escritorio (1280). Cada incidencia indica página y tamaño.
- Pruebas QA además de axe: errores de consola y de página, recursos con error HTTP, contenido mixto, y enlaces rotos entre las páginas visitadas. Los formularios solo se prueban en la demostración; en una web real nunca se rellenan ni se envían.
- Prompt exportable (Markdown) para Claude Code o Codex, con los fragmentos HTML delimitados como datos.
- Demostración con un fixture de defectos documentados (ver [catálogo](fixture-catalog.md)); demo de sitio multipágina con `target: "demo-site"`.

## Stack

| Capa                | Tecnología                                                                         |
| ------------------- | ---------------------------------------------------------------------------------- |
| Lenguaje            | TypeScript estricto (`tsconfig.base.json`)                                         |
| Interfaz            | React 19 + Vite 8, enrutado por hash                                               |
| API                 | Node.js 24 + Fastify 5                                                             |
| Motor               | Playwright (Chromium) + axe-core 4.14                                              |
| Contrato compartido | Zod 4 (`packages/shared`)                                                          |
| Persistencia        | SQLite con better-sqlite3 y migraciones numeradas                                  |
| Tests               | Vitest, React Testing Library, Playwright Test, `@axe-core/playwright`             |
| Calidad             | ESLint 9 (typescript-eslint, react-hooks, jsx-a11y), Prettier, Husky + lint-staged |
| CI                  | GitHub Actions; Dependabot semanal                                                 |

Node se fija en `.nvmrc` (24) y en `engines`; `engine-strict` impide instalar con otra versión.

## Instalación

```bash
npm ci
npx playwright install chromium
```

## Ejecución local

Para usarla, `npm start` (o doble clic en `Pink Bridge.command` en un Mac): instala lo que falte, compila, arranca en <http://127.0.0.1:4310> y abre el navegador.

Para desarrollar, en dos terminales:

```bash
PINK_BRIDGE_ENABLE_DEMO=1 npm run dev:api   # API en http://127.0.0.1:3001
npm run dev:web                             # Interfaz en http://127.0.0.1:5173 (proxy /api → 3001)
```

`PINK_BRIDGE_ENABLE_DEMO=1` habilita la demostración. Sin esa variable, `target: "demo"` responde 404.

## Variables de entorno

| Variable                        | Por defecto               | Uso                                                                                                       |
| ------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------- |
| `PORT`                          | `3001`                    | Puerto de la API                                                                                          |
| `HOST`                          | `127.0.0.1`               | Interfaz de escucha de la API                                                                             |
| `PINK_BRIDGE_DB`                | `data/pink-bridge.sqlite` | Fichero de la base de datos (carpeta `data/` ignorada por git)                                            |
| `PINK_BRIDGE_ENABLE_DEMO`       | desactivada               | Habilita el fixture de demostración                                                                       |
| `PINK_BRIDGE_ALLOW_REMOTE`      | desactivada               | Permite `HOST` distinto de loopback. Sin control de acceso delante, no usar                               |
| `PINK_BRIDGE_TOKEN`             | desactivada               | Si se define (16 caracteres o más), toda la API salvo `/api/health` exige `Authorization: Bearer <token>` |
| `PINK_BRIDGE_CREATE_PER_MINUTE` | `10`                      | Creaciones de análisis permitidas por IP y minuto; después responde `429 rate_limited`                    |
| `PINK_BRIDGE_PUBLIC`            | desactivada               | Con `1`, servicio abierto a cualquiera: ver «Servicio público»                                            |
| `PINK_BRIDGE_PUBLIC_PER_DAY`    | `50`                      | Revisiones al día entre todas las visitas (solo en modo público)                                          |
| `PINK_BRIDGE_WEB_ROOT`          | sin definir               | Carpeta con la interfaz compilada, que sirve la propia API                                                |

## Comandos

| Comando                      | Qué hace                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------- |
| `npm run lint`               | ESLint sobre todo el repositorio                                                   |
| `npm run format:check`       | Prettier en modo comprobación                                                      |
| `npm run typecheck`          | `tsc` en shared, API, interfaz y configs de Playwright                             |
| `npm run test:unit`          | Vitest: `@pink-bridge/shared`, lógica pura de la API y la interfaz                 |
| `npm run test:integration`   | Vitest con cobertura: API, motor con Chromium, proxy y persistencia                |
| `npm run test:e2e`           | Playwright en escritorio y móvil, con servidores automáticos                       |
| `npm run audit`              | `npm audit` con umbral `high`                                                      |
| `npm run cli -- audit <url>` | Auditoría para CI: línea base, `--fail-on-new` y código de salida (ver «CLI y CI») |
| `npm run build`              | Compila shared, API (`dist/`) e interfaz (`dist/`)                                 |

Umbrales de cobertura (fallan el comando si no se cumplen): líneas y sentencias 90 %, funciones 90 %, ramas 80 %.

## API

| Método y ruta                                                | Descripción                                                                                                                                                                                                                          |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /api/health`                                            | Estado del servicio                                                                                                                                                                                                                  |
| `POST /api/analyses`                                         | Crea un análisis: `url` o `target` (`"demo"` o `"demo-site"`), `submissionToken` UUID y, para recorrer el sitio, `maxPages` (1–10). Con `screenshots: false` no se guardan capturas. `202` si es nuevo, `200` si el token ya existía |
| `GET /api/analyses?limit&offset`                             | Histórico paginado                                                                                                                                                                                                                   |
| `GET /api/analyses/:id`                                      | Estado, etapa, resumen y errores de un análisis                                                                                                                                                                                      |
| `GET /api/analyses/:id/findings?kind&impact&ruleId`          | Incidencias con filtros y paginación (`limit` 1–1000, `offset`)                                                                                                                                                                      |
| `GET /api/analyses/:id/screenshots`                          | Capturas de la revisión: página, tamaño de ventana y medidas. Vacío si no hay                                                                                                                                                        |
| `GET /api/analyses/:id/screenshots/:index`                   | Imagen JPEG de una captura                                                                                                                                                                                                           |
| `DELETE /api/analyses/:id/screenshots`                       | Borra las capturas y conserva las incidencias. `204`                                                                                                                                                                                 |
| `GET /api/analyses/:id/reviews`                              | Estados de revisión del análisis                                                                                                                                                                                                     |
| `GET /api/analyses/:id/agent-prompts?lang=es\|en`            | Markdown con las incidencias pendientes para un agente de código (solo análisis completados)                                                                                                                                         |
| `PATCH /api/findings/:id/review`                             | Guarda estado y nota de revisión                                                                                                                                                                                                     |
| `GET /api/analyses/:id/criteria`                             | Criterios de WCAG ya revisados por una persona                                                                                                                                                                                       |
| `PATCH /api/analyses/:id/criteria/:criterion`                | Guarda el resultado de un criterio y su nota. La nota es obligatoria si falla o si se descarta un problema encontrado                                                                                                                |
| `GET /api/analyses/:id/report?format=json\|html&lang=es\|en` | Informe descargable (solo análisis completados). Con `images=1`, el HTML incluye las capturas con los problemas numerados                                                                                                            |
| `GET /api/analyses/compare?from&to`                          | Comparación de dos análisis completados de la misma URL                                                                                                                                                                              |

Los errores siguen el formato `{ "error": { "code", "message" } }`. Un análisis fallido responde con su `errorCode`; nunca se presenta como ausencia de incidencias.

## Estructura

```text
apps/
  api/
    src/analyzer/      Validación de URL, guardia SSRF, proxy de salida, motor axe, normalización
    src/analysis/      Servicio, cola de un trabajo, almacén, comparación
    src/reports/       Modelo de informe y renderizados JSON y HTML
    src/persistence/   SQLite, migraciones y triggers de inmutabilidad
    src/routes/        Rutas HTTP
  web/
    src/views/         Inicio, análisis (progreso y resultados), histórico, comparación
    src/components/    Incidencias, editor de revisión, resumen, formulario de comparación
packages/
  shared/              Esquemas Zod y tipos del contrato HTTP
tests/
  e2e/                 Flujos de usuario en Chromium (escritorio y móvil)
  fixtures/            Páginas de prueba: demo con defectos y subrecursos hostiles
docs/
  fixture-catalog.md   Qué detecta axe en el fixture y qué queda para revisión manual
```

## Seguridad

- **Validación de URL:** solo http y https; sin credenciales embebidas; puertos 80 y 443; rechaza parámetros de query con nombres de token o credencial.
- **Guardia SSRF:** rangos privados, loopback, link-local, metadatos cloud y mapeos IPv4 en IPv6 bloqueados. Un host se valida resolviendo todas sus direcciones.
- **Proxy de salida:** Chromium no sale a la red directamente. Cada conexión (documento, redirección, subrecurso, túnel HTTPS) pasa por un proxy local que valida el destino y conecta a la IP validada, sin volver a resolver el nombre.
- **Aislamiento del navegador:** contexto nuevo por análisis, sin cookies ni almacenamiento, sin permisos, sin descargas, service workers bloqueados, sandbox activo.
- **Límites:** timeout de navegación, timeout total, tamaño máximo por respuesta y presupuesto de bytes por túnel.
- **Evidencias:** solo fragmentos HTML truncados; valores de campos y atributos sensibles redactados; sin HTML completo.
- **Capturas:** se guardan solo en la base de datos local y ayudan a ver dónde está cada problema. Antes de hacerlas se tapa lo escrito en los campos de formulario, pero el resto de la página se ve tal cual, también los nombres o datos que muestre. Se pueden desactivar en cada revisión (`screenshots: false`) y borrar después sin perder los resultados. Los avisos de cookies, chats y ventanas que flotan sobre la página no salen en la imagen: se ocultan en local, sin pulsarlos ni aceptar nada. Sus problemas siguen en la lista, sin recuadro. El CLI y la GitHub Action no hacen capturas.
- **Informes HTML:** todo texto escapado y política `default-src 'none'`. Las capturas solo se incluyen si se piden (`images=1`) y van dentro del propio fichero.
- **Acceso opcional:** `PINK_BRIDGE_TOKEN` exige un token Bearer comparado en tiempo constante.
- **Límite de creación:** ventana fija de un minuto por IP en `POST /api/analyses`.
- **Proxy con credenciales:** cada sesión de navegador usa usuario y contraseña aleatorios; sin ellos el proxy responde 407.

## Servicio público

La etapa `public` del `Dockerfile` reúne interfaz y API en un contenedor para que cualquiera revise su web desde un enlace, sin cuenta:

```bash
docker build --target public -t pink-bridge-public .
docker run --rm --security-opt seccomp=unconfined -p 127.0.0.1:8080:8080 pink-bridge-public
```

- **Privacidad.** No hay historial común. Cada revisión tiene un identificador aleatorio y solo la ve quien lo conoce; el navegador recuerda las suyas.
- **Nada en disco.** Todo está en memoria. Se borra a las 24 horas, al reiniciar o cuando hay más de 30 revisiones terminadas.
- **Límites.** Por visitante, 3 revisiones por minuto y 10 al día; 50 al día en total, 3 páginas por revisión y 5 en cola. Los contadores también están en memoria: con varias copias del servicio, cada una lleva los suyos, así que conviene limitarlo a una.
- **Solo mira.** No prueba formularios en las webs revisadas.
- **IP del visitante.** Se lee de la última dirección de `X-Forwarded-For`, la que añade el proxy del alojamiento. Hace falta exactamente un proxy delante; sin él, un visitante podría inventarse la cabecera y saltarse su límite (el total sigue valiendo).

## Limitaciones y riesgos residuales

- **Automatización parcial.** axe-core no detecta todo: el fixture documenta tres defectos que no detecta, uno de los cuales encuentra el recorrido con teclado (ver catálogo). Las pruebas no sustituyen la navegación manual con teclado, los lectores de pantalla, el zoom ni el reflow, ni las pruebas con personas usuarias.
- **Recorrido con teclado.** Solo en tamaño de escritorio y solo con el tabulador, hasta 12 segundos o 100 paradas. No pulsa botones ni envía formularios, así que no revisa menús ni ventanas que se abren al pulsar. Si no llega al final, lo dice y no da por inalcanzable lo que falta. Durante el recorrido se bloquean los envíos de datos y los cambios de página.
- **Estado de la página.** Solo se evalúa el DOM tras la carga. No se cubren flujos interactivos ni contenido que aparece después.
- **HTTPS tunelizado.** El proxy no puede inspeccionar el contenido de los túneles HTTPS. Los límites de tamaño de esas conexiones son un presupuesto de bytes por túnel, no por respuesta.
- **Resolución por sesión de análisis.** Dentro de un mismo análisis, cada nombre de host se resuelve una sola vez y todas sus conexiones usan esa respuesta. Cada conexión sigue validando las direcciones contra el guardia de IP antes de conectar, así que un DNS que cambie a mitad del análisis no lleva el tráfico a otro destino. Un fallo de resolución no se guarda, y un análisis nuevo vuelve a resolver. Como defensa en profundidad, el despliegue debería limitar la salida de red del proceso de la API.
- **Comparación aproximada.** Las coincidencias aproximadas comparan regla y fragmento HTML, no selector; pueden no ser el mismo elemento. Una incidencia "resuelta" no está verificada como corregida.
- **Revisiones por análisis.** Los estados de revisión son de cada análisis: una nueva ejecución empieza con las incidencias sin revisar.
- **Acceso y cuotas.** Sin `PINK_BRIDGE_TOKEN` la API no pide autorización. El límite por IP (`PINK_BRIDGE_CREATE_PER_MINUTE`) solo cubre la creación de análisis, y la cola admite 20 pendientes (`429 queue_full`). Con token activo, la interfaz muestra un campo «Token de acceso» en la cabecera. El token se guarda solo en `sessionStorage` (se borra al cerrar la pestaña), nunca va en la URL, y la interfaz lo envía en cada petición y en las descargas. La demostración no tiene ese campo. Salvo en modo público, no exponer en internet sin control de acceso delante. El arranque rechaza `HOST` no loopback salvo `PINK_BRIDGE_ALLOW_REMOTE=1`.
- **Proxy de salida.** Exige credenciales aleatorias de un solo uso que solo conoce el navegador de cada sesión. El guardia SSRF sigue aplicando: solo alcanza destinos públicos.
- **Tamaño de hallazgos.** Se guardan como mucho 50 elementos por incidencia; `affectedNodeCount` indica el total real. La API pagina las incidencias.
- **Evidencias.** Solo se conservan atributos de una lista permitida; el resto se sustituye por `[omitido]` y la query de las URL se oculta.
- **Recorrido de sitio.** Acotado por `maxPages` y mismo origen. Un solo Chromium sirve a todo el recorrido y se auditan 2 páginas a la vez; un sitio grande aun así tarda minutos. No sigue enlaces de otros dominios ni sitemaps.
- **Cola.** Tras un reinicio, los análisis en cola se reanudan. Los que estaban en curso se marcan como interrumpidos y no se reintentan.
- **Formularios.** En una web real nunca se rellenan ni se envían. Solo se prueban en la demostración: los 3 primeros de cada página, con datos de prueba fijos y sin salir a la red.
- **Enlaces rotos.** Solo se detectan entre las páginas visitadas por el recorrido.
- **Pruebas de CI.** Los workflows de GitHub Actions (`ci.yml`, `a11y-demo.yml`) estaban en verde en `main` en la última comprobación; el estado actual está en la pestaña Actions del repositorio. Los mismos comandos de `CONTRIBUTING.md` se ejecutan en local.

## CLI y CI

El ejemplo para copiar está en el [README](../README.es.md#en-tu-ci). Aquí está el detalle.

### Línea base

La línea base es un JSON con las incidencias de una auditoría: regla, gravedad, página, tamaño y huellas. No guarda HTML, texto de la página ni nodos, así que puede versionarse en git sin exponer contenido.

- Créala con `--write-baseline <archivo>` y actualízala a propósito, en una rama, cuando la web cambie a propósito.
- Cada incidencia se empareja primero por huella fuerte (mismo selector y fragmento) y después por huella débil (misma regla y fragmento).
- Una línea base solo sirve para la misma dirección y el mismo modo (página o sitio). Si no coinciden, el CLI sale con código 2.

### Opciones principales

| Opción                       | Qué hace                                                                                   |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| `--baseline <archivo>`       | Compara con la línea base.                                                                 |
| `--write-baseline <archivo>` | Guarda el resultado como nueva línea base.                                                 |
| `--fail-on-new`              | Sale con código 1 si hay nuevas incidencias con la gravedad mínima. Requiere `--baseline`. |
| `--min-impact <gravedad>`    | `critical`, `serious`, `moderate` o `minor`. Por defecto, `serious`.                       |
| `--include-review`           | Incluye las comprobaciones de revisión manual. Por defecto, no.                            |
| `--report <carpeta>`         | Escribe `report.html` y `report.json`.                                                     |
| `--max-pages <1-50>`         | Revisa varias páginas del mismo sitio. Por defecto, 1.                                     |
| `--pause-ms <0-10000>`       | Pausa entre páginas. Por defecto, 500 ms.                                                  |
| `--lang <es\|en>`            | Idioma de la salida y de los informes. Por defecto, `es`.                                  |
| `--demo-site`                | Audita el sitio de demostración del repositorio, sin red.                                  |

### Códigos de salida

| Código | Significado                                                                                       |
| ------ | ------------------------------------------------------------------------------------------------- |
| 0      | Auditoría completada, sin nuevas incidencias que fallen.                                          |
| 1      | Hay nuevas incidencias con gravedad igual o superior a `--min-impact` (solo con `--fail-on-new`). |
| 2      | Uso incorrecto o línea base no válida.                                                            |
| 3      | La auditoría no se pudo completar. Nunca equivale a «sin incidencias».                            |

### Límites de esta función

- **Solo páginas públicas.** El CLI no inicia sesión ni recibe cookies. Para una web con acceso restringido hace falta un entorno de preproducción accesible sin login.
- **Sin localhost ni redes privadas.** El guardia SSRF se mantiene igual que en la API: no hay opción para saltárselo. Para probar en el mismo runner, usa `--demo-site` o una URL de preproducción pública.
- **Límites de tasa.** Como máximo 50 páginas y una pausa mínima entre lotes de páginas, configurable con `--pause-ms`.
- **Mismo alcance que la API.** Solo se detectan los problemas que axe-core y las sondas detectan. Una incidencia «resuelta» no está verificada como corregida.
- **Revisión manual fuera por defecto.** Las comprobaciones que requieren una persona no bloquean el CI salvo con `--include-review`.
- **Sin paquete en npm.** El CLI se ejecuta desde este repositorio con `npm run cli`, o desde otro con la GitHub Action.

## Pruebas con lector de pantalla

Debajo de la revisión de los 55 criterios hay ocho pruebas guiadas para hacer con VoiceOver o NVDA. Las hace una persona; Pink Bridge no escucha la página. Sin hacerlas salen como «sin comprobar», también en el informe, y marcar un fallo exige una nota.

## Zonas con acceso

El CLI puede revisar páginas que piden iniciar sesión. Pink Bridge nunca pide ni guarda usuario o contraseña: inicias sesión tú en un navegador y guardas la sesión.

```bash
npx playwright open --save-storage=sesion.json https://ejemplo.com/entrar
```

```bash
npm run cli -- audit https://ejemplo.com/cuenta --max-pages 20 --session sesion.json
```

- `sesion.json` contiene cookies: trátalo como una contraseña y bórralo al terminar. Git lo ignora.
- El informe puede incluir fragmentos de HTML con datos de la cuenta. Usa una cuenta de prueba.
- Con sesión no se siguen enlaces que parecen cerrar sesión o borrar (`logout`, `salir`, `delete`…), pero ese filtro mira solo la dirección. Audita con una cuenta sin datos reales y solo con permiso del dueño del sitio.
- Si la sesión ha caducado, se auditará la pantalla de acceso: comprueba las páginas del informe.

## Interacción, zoom y pantalla estrecha

En cada página también se abre hasta un máximo de 8 menús, acordeones y ventanas, y se envían vacíos los formularios con campos obligatorios (en una web ajena la petición se intercepta y no llega al servidor). En escritorio se comprueba además el espaciado del texto (WCAG 1.4.12), el texto al 200 % (1.4.4) y el ancho de 320 px (1.4.10). Si no queda tiempo, estas pruebas se recortan: que no haya hallazgos no demuestra que esté bien.
