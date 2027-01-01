# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## Sin publicar

### Añadido

- Recorrido con el teclado: Pink Bridge pasa por la página con el tabulador, como quien no usa ratón, y dibuja el camino numerado sobre la captura y en el informe HTML. Señala dónde se queda atascado, dónde no se ve el foco y qué controles no se alcanzan. Lo dudoso, como un orden extraño, queda para que lo mire una persona. No pulsa botones, así que no revisa lo que se abre al pulsar.
- Revisión completa con WCAG 2.2: los 55 criterios de nivel A y AA, uno a uno, con lo que hay que mirar en cada uno. Una persona decide si se cumple, falla o no aplica, y el informe recoge el resultado, las notas y los problemas relacionados. Lo que nadie ha mirado sale como «sin comprobar», nunca como cumplido.

### Cambiado

- Las reglas nuevas del teclado cuentan como incidencias automáticas. Si usas `--fail-on-new`, la próxima auditoría puede fallar por problemas que ya estaban: revísalos y vuelve a generar la línea base con `--write-baseline`.

## 0.2.0 - 2026-12-30

### Añadido

- Servicio público: una imagen de Docker con la que cualquiera revisa su web desde un enlace, sin cuenta. Cada visitante ve solo sus revisiones, todo se borra en menos de un día y hay límites diarios.
- Guía y script para publicarlo en Google Cloud con una sola línea.
- `npm start`, o doble clic en `Pink Bridge.command` en un Mac, lo prepara todo y abre Pink Bridge en el navegador.
- La dirección se puede escribir sin `https://`.

- El informe HTML puede incluir las capturas con cada problema numerado encima. Hay que pedirlo (`images=1`), porque pueden enseñar datos de la página.
- Página de ejemplo nueva, una panadería inventada con cinco problemas, y demo con capturas.
- Cada revisión guarda una captura de cada página y la posición de cada problema. Lo escrito en los formularios sale tapado, y las capturas se pueden desactivar o borrar. El CLI y la GitHub Action no hacen capturas.
- Casilla «No guardar capturas» en la portada y enlace «Comparar con la anterior» en cada revisión de la lista.

### Cambiado

- La pantalla de espera dice cuánto puede tardar de verdad y, al revisar varias páginas, avanza cuando empieza a buscar problemas.
- Portada, cabecera y colores nuevos, más sencillos, en claro y en oscuro. La tipografía Inter se sirve desde el propio proyecto, sin peticiones a terceros.
- En la demo publicada, «Ver un ejemplo» abre una revisión ya hecha y ya no hay botones que no funcionan.
- Pantalla de resultados nueva, pensada para quien no programa: la captura señala cada problema con un número, la lista va del más grave al menos grave y cada problema explica con palabras corrientes qué pasa, a quién afecta y cómo se arregla. Los filtros, las descargas y los datos técnicos siguen estando, plegados.
- Informe HTML rehecho con el mismo diseño y las mismas frases que la pantalla de resultados: titular claro, captura numerada, recorte de cada problema y lo técnico plegado. Se ve bien en el móvil, en oscuro e impreso.
- Catorce comprobaciones más se explican con palabras llanas, en español y en inglés. Los errores de consola y los archivos que no cargan se juntan en un solo problema y van al final de su lista.

### Corregido

- Si Pink Bridge está cerrado, la página lo dice y explica cómo volver a abrirlo, en vez de «No se pudo conectar con el servidor».
- Al cerrar la ventana de Pink Bridge, el programa termina enseguida. Antes podía seguir en marcha un par de minutos si el navegador estaba abierto.
- Una página a la que llevan varias direcciones, como la portada con y sin `www`, se revisa y se cuenta una sola vez.
- Al revisar varias páginas de una web real ya no se rellenan ni se envían sus formularios. Solo se prueban los de la demostración.
- Las capturas ya no salen tapadas por avisos de cookies, chats o ventanas, esperan a las imágenes que cargan al bajar y colocan cada recuadro donde queda el elemento al acabar su animación. Tampoco se quedan sin hacer cuando la página tiene vídeos o publicaciones incrustadas que aún no han cargado.

## 0.1.0 - 2026-12-30

Primera versión publicada.

### Añadido

- README en inglés y en español, con un ejemplo de la GitHub Action para copiar, y guía para probar con VoiceOver.
- Interfaz en español e inglés, con botón para cambiar. Al entrar sigue el idioma del navegador; `?lang=en` y `?lang=es` lo fijan en un enlace.
- Informes HTML y JSON e instrucciones para asistentes en inglés, con `?lang=en` en la API, `--lang en` en el CLI y `language` en la GitHub Action (inglés por defecto).
- GitHub Action (`action.yml`) para auditar una web desde cualquier repositorio, con resumen en la ejecución e informe.
- CLI `npm run cli -- audit` para CI: línea base versionable, `--fail-on-new` por gravedad y códigos de salida estables.
- Workflows de GitHub Actions: `a11y-demo.yml` (funcionando con el sitio de demostración) y `a11y-audit.example.yml` como plantilla.
- Recorrido de sitio con un solo navegador, dos páginas a la vez y pausa configurable entre lotes.
- Token opcional para la API (`PINK_BRIDGE_TOKEN`) y límite de creación por IP (`PINK_BRIDGE_CREATE_PER_MINUTE`).
- Paginación de incidencias en la API y tope de elementos guardados por incidencia.
- Filtros de incidencias en la dirección y borrador de la URL en la sesión.

### Cambiado

- El informe muestra el estado de revisión con palabras, no con su nombre interno.
- Interfaz redactada en lenguaje llano; «análisis» pasa a «revisión» en la interfaz (la API conserva el nombre).
- Evidencias con lista permitida de atributos; el resto se sustituye por `[omitido]`.
- Los análisis en cola se reanudan tras un reinicio; los que estaban en curso siguen marcándose como interrumpidos.

### Corregido

- La auditoría espera a que acaben las animaciones de entrada; antes podía dar fallos de contraste falsos a mitad de un fundido.
- El detalle de un problema se abre junto a su tarjeta y se cierra con Escape; antes salía al final de la lista.
- Los botones que trabajan (guardar, copiar, revisar) ya no pierden el foco del teclado.
- «Saltar al contenido» llevaba a «No encontramos esta página» en vez de saltar.
- Cada vista tiene su propio título de pestaña y recibe el foco al navegar.
- Casilla de recorrido de sitio centrada en la interfaz.
- Etiqueta de accesibilidad de los botones «Repetir revisión» y «Ver cómo arreglarlo».
- El informe de un sitio no decía en qué página ni en qué tamaño estaba cada incidencia.
