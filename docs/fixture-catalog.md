# Catálogo del fixture de demostración

Fixture: `tests/fixtures/demo/index.html`. Página intencionadamente defectuosa, usada solo para probar el motor y la interfaz. No forma parte de la aplicación.

Resultados medidos con **axe-core 4.14.0** y Chromium (Playwright 1.65), sin ajustes manuales. Si cambia el fixture o la versión de axe, hay que volver a medir.

## Detectados automáticamente por axe

| ID       | Defecto                                             | Regla axe        | Impacto  | WCAG                               |
| -------- | --------------------------------------------------- | ---------------- | -------- | ---------------------------------- |
| DEMO-001 | Imagen sin `alt`                                    | `image-alt`      | critical | 1.1.1                              |
| DEMO-002 | Botón sin nombre accesible (solo SVG `aria-hidden`) | `button-name`    | critical | 4.1.2                              |
| DEMO-004 | Contraste insuficiente (`#9aa0a6` sobre `#ffffff`)  | `color-contrast` | serious  | 1.4.3                              |
| DEMO-005 | Encabezados saltados (`h1` → `h4`)                  | `heading-order`  | moderate | sin criterio WCAG (buena práctica) |
| DEMO-006 | Enlace vacío                                        | `link-name`      | serious  | 2.4.4, 4.1.2                       |

## Detectados por el recorrido con teclado

| ID       | Defecto                                                    | Regla                    | Impacto  | WCAG  |
| -------- | ---------------------------------------------------------- | ------------------------ | -------- | ----- |
| DEMO-006 | El enlace vacío recibe el foco, pero no se ve              | `keyboard-focus-visible` | serious  | 2.4.7 |
| DEMO-008 | `div` con `onclick` no enfocable ni accionable con teclado | `keyboard-unreachable`   | critical | 2.1.1 |

Los atascos y el orden se prueban en `tests/fixtures/keyboard`.

## No detectados (falsos negativos conocidos)

| ID       | Defecto                                                             | Motivo                                            | Cómo se revisa                                                |
| -------- | ------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------- |
| DEMO-003 | Campo sin `label` asociado, solo `placeholder`                      | axe acepta `placeholder` como nombre accesible    | Revisión manual del nombre accesible (árbol de accesibilidad) |
| DEMO-007 | Error de validación solo en color, sin asociación ni `aria-invalid` | Requiere evaluar el comportamiento del formulario | Revisión manual con lector de pantalla y prueba de envío      |

## Revisión manual adicional

El fixture incluye un párrafo de recordatorio. Estas comprobaciones no pueden automatizarse con fiabilidad en el MVP:

- Si el orden de tabulación tiene sentido y el foco se distingue bien. El recorrido solo avisa de los fallos claros y de los saltos dudosos.
- Reflow y zoom al 200 %.
- Lectura con lector de pantalla.

## Reglas de uso

- El motor debe detectar las 7 incidencias automáticas: 5 de axe y 2 del recorrido con teclado. Si una desaparece, es una regresión del motor o de axe, y debe investigarse antes de aceptarla.
- Las incidencias de la tabla "No detectados" nunca se presentan como superadas. La aplicación las mostrará como revisión manual, no como aprobadas.
- Los IDs `DEMO-###` son estables y se usan en tests y en esta documentación.

# Página de ejemplo: Horno Aurora

Fixture: `tests/fixtures/horno/`. Es la página que abre «Ver un ejemplo» y la que se usa en la demo publicada. El negocio es inventado, los dibujos son propios y la tipografía es Inter (licencia OFL, `inter-LICENSE.txt`).

| ID        | Defecto intencionado                       | Regla axe        | Impacto  |
| --------- | ------------------------------------------ | ---------------- | -------- |
| HORNO-001 | Botón de buscar sin nombre                 | `button-name`    | critical |
| HORNO-002 | Imagen principal sin texto alternativo     | `image-alt`      | critical |
| HORNO-003 | Horario en gris claro sobre blanco         | `color-contrast` | serious  |
| HORNO-004 | Enlace con solo una flecha                 | `link-name`      | serious  |
| HORNO-005 | De un título `h1` se pasa a un título `h4` | `heading-order`  | moderate |

`npm run docs:demo-snapshot` la revisa dos veces: primero una copia a la que se le quitan el idioma y el título de la página, y después la original. Así la comparación de la demo enseña dos problemas resueltos de verdad.
