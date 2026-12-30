# Pantalla de resultados: diseño cerrado

Aspecto: `boceto/Resultados.dc.html` y `boceto/ResultadosMovil.dc.html`. Este documento manda en el comportamiento.

## Piezas (ficheros pequeños en `apps/web/src/components/results/`)

1. `groups.ts` (puro, con pruebas): agrupa incidencias por tipo + regla (las `qa-*`, también por descripción). Gravedad del grupo: la peor. Orden: critical, serious, moderate, minor, unknown. `needs_review` va en una lista aparte. Tres niveles visibles: «Impide usarla» (critical), «La hace difícil» (serious), «Molesta un poco» (moderate, minor); unknown: «Gravedad sin valorar».
2. `plain.es.ts` y `plain.en.ts`: textos llanos por regla `{ title, what, nowLabel, now, fixed, fix }`. Sin entrada: título y explicación de `findingText`, y no se enseña el par ahora/arreglado.
3. `CapturePane.tsx`: imagen, números y recuadros en % sobre la captura. Un botón por problema, en su primer sitio; al elegirlo se recuadran todos sus sitios. Alto máximo con desplazamiento propio, alcanzable con teclado. Si hay varias capturas, un selector de página y tamaño. Por defecto, escritorio. Separa los números que se pisan.
4. `ProblemItem.tsx`: acordeón (`h3 > button[aria-expanded]`). El primero, abierto. Dentro: recorte ampliado 5:2, qué pasa, «Ahora se oye» y «Arreglado, por ejemplo», cómo se arregla, dónde pasa (páginas, o «Solo en móvil»), «Detalles para quien programa» (selector, código, WCAG, texto técnico, enlace) y «Apuntar mi seguimiento» (vale para todo el grupo; en la demo no se muestra).
5. `SharePanel.tsx`: el botón «Compartir informe» despliega una casilla «Incluir las capturas» (solo si hay; avisa de que pueden enseñar datos de la página) y «Descargar informe».
6. `MoreOptions.tsx`, plegado: comparar con la anterior, filtros, resumen en cifras, datos JSON, instrucciones para asistentes, borrar capturas (con confirmación; no en la demo), datos de la revisión y glosario.

## Reglas

- Titular desde los grupos: «Hay N cosas que impiden usar esta web»; si no hay ninguna, «Hay N cosas que hacen difícil usar esta web»; si no, «Hay N detalles que mejorar»; si no, «No hemos encontrado problemas automáticos». Con singular correcto. Debajo: «Otras N cosas la hacen más incómoda» y, si toca, «N puntos los tiene que mirar una persona».
- Elegir en la captura abre el problema en la lista, y al revés. Escape cierra y devuelve el foco, salvo en la nota y el desplegable.
- Los filtros siguen en la dirección (`tipo`, `gravedad`, `regla`). Con un filtro activo, encima de la lista: «Mostrando X de Y» y «Quitar filtros». Los números de los problemas no cambian al filtrar.
- Sin `box`: si el selector es `html` o `body`, «Afecta a toda la página». Si no, «No se puede señalar en la captura: está oculto o fuera de ella». Sin capturas, una sola frase en vez del panel.
- Imagen: sin token, `src` directo; con token, `fetch` con cabecera y URL de objeto, liberada al desmontar.
- `demo.ts`: `/screenshots` → `screenshots.json`; `/screenshots/N` → `screenshots/N.jpg`; informe HTML con `images=1` → `report-images.html` o `report-images.en.html`.
- El h1 recibe el foco cuando aparecen los resultados.
- Retoques del inicio: quitar de ahí el glosario; recortar la sombra de la ilustración en la banda gris sin cortar el globo; «English» del mismo tamaño que «Revisiones».

## Textos llanos en español (el inglés, natural y no literal)

| Regla | Título | Qué pasa | Ahora → arreglado | Cómo se arregla |
| --- | --- | --- | --- | --- |
| button-name | Un botón no dice para qué sirve | Quien no ve la pantalla llega a este botón y no sabe qué hace. | Se oye «Botón» → «Buscar, botón» | Ponle un nombre que diga lo que hace, como «Buscar» o «Cerrar». |
| image-alt | Una imagen no tiene descripción | Quien no puede ver la imagen no sabe qué hay en ella. | Se oye «Imagen» → «Hogaza de pan recién hecha» | Escribe una frase corta que cuente qué se ve. Si es solo un adorno, márcala como decorativa. |
| color-contrast | Un texto casi no se ve | El color del texto se parece demasiado al del fondo. Cuesta leerlo a pleno sol o con poca vista. | Se ve: texto y fondo parecidos → texto que se distingue bien | Separa más los dos colores: oscurece uno o aclara el otro. |
| link-name | Un enlace no dice adónde lleva | Quien no ve la pantalla oye que hay un enlace, pero no adónde va. | Se oye «Enlace» → «Ver los encargos, enlace» | Añádele un texto que diga adónde lleva. |
| heading-order | Los títulos están desordenados | Quien no ve la pantalla salta de título en título, como en un índice. Aquí falta un nivel y el índice se rompe. | El índice se salta un nivel → título 1, título 2, título 3 | Ordena los títulos sin saltarte ningún nivel. |
| label | Un campo no dice qué hay que escribir | Quien no ve la pantalla llega al campo y no sabe qué dato se le pide. | Se oye «Cuadro de texto» → «Correo electrónico, cuadro de texto» | Pon una etiqueta junto al campo y únela a él. |
| select-name | Un desplegable no dice para qué es | Quien no ve la pantalla oye las opciones, pero no qué está eligiendo. | Se oye «Desplegable» → «Provincia, desplegable» | Pon una etiqueta junto al desplegable y únela a él. |
| html-has-lang | La página no dice en qué idioma está | Un lector de pantalla puede leerla con el acento de otro idioma. | | Indica el idioma de la página en el código. Es un cambio pequeño. |
| document-title | La página no tiene título | Con varias pestañas abiertas, no se sabe cuál es esta. | | Dale un título corto que diga qué página es. |
| meta-viewport | La página no deja ampliar | Quien ve poco no puede agrandar el texto con los dedos. | | Quita el bloqueo del zoom. |
| target-size | Un botón o enlace es demasiado pequeño | Es fácil fallar al pulsarlo, sobre todo en el móvil o con temblor en las manos. | | Hazlo más grande o sepáralo de los demás. |
| frame-title | Un contenido incrustado no dice qué es | Quien no ve la pantalla no sabe si le interesa entrar. | | Ponle un título, como «Mapa de la tienda». |
| landmark-one-main, region | Parte de la página queda suelta | Quien usa un lector de pantalla no puede saltar directamente a ella. | | Marca en el código las zonas de la página: cabecera, contenido y pie. |
| page-has-heading-one | Falta el título principal | Quien salta de título en título no encuentra el comienzo de la página. | | Pon un título principal al empezar el contenido. |
| list, listitem | Una lista está mal montada | Un lector de pantalla no puede decir cuántos elementos tiene. | | Marca la lista y sus elementos como tales en el código. |
| qa-broken-link | Un enlace no funciona | Lleva a una página que da error. | | Corrige la dirección o quita el enlace. |
| qa-page-unreachable | Una página no se pudo revisar | No cargó bien, así que no sabemos si tiene problemas. | | Comprueba que la página abre y vuelve a revisarla. |
