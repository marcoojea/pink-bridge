import type { Language } from "./i18n.js";

export interface CriterionText {
  readonly name: string;
  /** Qué tiene que hacer una persona para decidir, sin jerga. */
  readonly check: string;
}

export interface Criterion {
  readonly id: string;
  readonly level: "A" | "AA";
  readonly text: Readonly<Record<Language, CriterionText>>;
}

function criterion(
  id: string,
  level: Criterion["level"],
  es: readonly [name: string, check: string],
  en: readonly [name: string, check: string],
): Criterion {
  return {
    id,
    level,
    text: { es: { name: es[0], check: es[1] }, en: { name: en[0], check: en[1] } },
  };
}

/**
 * Los 55 criterios de nivel A y AA de WCAG 2.2 (Recomendación del W3C de 12 de diciembre de 2024).
 * El 4.1.1 no está: WCAG 2.2 lo retiró. Los nombres en inglés son los oficiales; los españoles y las
 * instrucciones son propios, no una traducción oficial del W3C.
 */
export const CRITERIA: readonly Criterion[] = [
  criterion(
    "1.1.1",
    "A",
    [
      "Contenido no textual",
      "Mira cada imagen, icono y gráfico. Su texto alternativo debe contar lo mismo que la imagen, y las decorativas deben quedar ocultas al lector de pantalla.",
    ],
    [
      "Non-text Content",
      "Look at every image, icon and chart. Its text alternative must say the same as the image, and decorative ones must be hidden from screen readers.",
    ],
  ),
  criterion(
    "1.2.1",
    "A",
    [
      "Solo audio y solo vídeo (grabado)",
      "Si hay grabaciones solo de audio, busca su transcripción. Si hay vídeos sin sonido, busca un texto o un audio que cuente lo mismo.",
    ],
    [
      "Audio-only and Video-only (Prerecorded)",
      "For audio-only recordings, look for a transcript. For silent videos, look for text or audio that tells the same story.",
    ],
  ),
  criterion(
    "1.2.2",
    "A",
    [
      "Subtítulos (grabado)",
      "Reproduce cada vídeo grabado con sonido. Debe tener subtítulos correctos, con los diálogos y los sonidos importantes.",
    ],
    [
      "Captions (Prerecorded)",
      "Play every recorded video with sound. It must have accurate captions, including dialogue and important sounds.",
    ],
  ),
  criterion(
    "1.2.3",
    "A",
    [
      "Audiodescripción o alternativa (grabado)",
      "En los vídeos grabados, lo que solo se ve debe estar también en una audiodescripción o en un texto completo.",
    ],
    [
      "Audio Description or Media Alternative (Prerecorded)",
      "In recorded videos, anything that is only shown must also be in an audio description or a full text alternative.",
    ],
  ),
  criterion(
    "1.2.4",
    "AA",
    [
      "Subtítulos (en directo)",
      "Si hay emisiones en directo con sonido, comprueba que llevan subtítulos mientras se emiten.",
    ],
    [
      "Captions (Live)",
      "If there are live broadcasts with sound, check that they are captioned while they are on air.",
    ],
  ),
  criterion(
    "1.2.5",
    "AA",
    [
      "Audiodescripción (grabado)",
      "Los vídeos grabados deben tener audiodescripción de lo que solo se ve. Aquí un texto aparte no basta.",
    ],
    [
      "Audio Description (Prerecorded)",
      "Recorded videos must have an audio description of what is only shown. A separate text is not enough here.",
    ],
  ),
  criterion(
    "1.3.1",
    "A",
    [
      "Información y relaciones",
      "Lo que se entiende por el aspecto (títulos, listas, tablas, grupos de campos) debe estar también en el código. Revísalo con un lector de pantalla o con el inspector.",
    ],
    [
      "Info and Relationships",
      "What the layout conveys (headings, lists, tables, field groups) must also be in the code. Check with a screen reader or the inspector.",
    ],
  ),
  criterion(
    "1.3.2",
    "A",
    [
      "Secuencia con sentido",
      "Lee la página en el orden del código, por ejemplo con un lector de pantalla. El contenido debe seguir teniendo sentido.",
    ],
    [
      "Meaningful Sequence",
      "Read the page in code order, for example with a screen reader. The content must still make sense.",
    ],
  ),
  criterion(
    "1.3.3",
    "A",
    [
      "Características sensoriales",
      "Busca instrucciones como «pulsa el botón redondo» o «mira a la derecha». No pueden depender solo de la forma, el tamaño, la posición o el sonido.",
    ],
    [
      "Sensory Characteristics",
      "Look for instructions such as “press the round button” or “see the right-hand side”. They cannot rely only on shape, size, position or sound.",
    ],
  ),
  criterion(
    "1.3.4",
    "AA",
    [
      "Orientación",
      "Gira el móvil. La página debe funcionar en vertical y en horizontal, salvo que una orientación sea imprescindible.",
    ],
    [
      "Orientation",
      "Rotate the phone. The page must work in portrait and landscape, unless one orientation is essential.",
    ],
  ),
  criterion(
    "1.3.5",
    "AA",
    [
      "Identificar el propósito de los campos",
      "Los campos que piden datos de quien los rellena (nombre, correo, teléfono…) deben llevar el atributo autocomplete correcto.",
    ],
    [
      "Identify Input Purpose",
      "Fields asking for the user's own details (name, email, phone…) must have the right autocomplete attribute.",
    ],
  ),
  criterion(
    "1.4.1",
    "A",
    [
      "Uso del color",
      "Mira la página en blanco y negro. Enlaces, errores, estados y gráficos deben entenderse sin distinguir colores.",
    ],
    [
      "Use of Color",
      "View the page in greyscale. Links, errors, states and charts must make sense without telling colours apart.",
    ],
  ),
  criterion(
    "1.4.2",
    "A",
    [
      "Control del audio",
      "Si algo suena solo durante más de 3 segundos, debe haber forma de pararlo o de bajar su volumen sin tocar el del equipo.",
    ],
    [
      "Audio Control",
      "If anything plays by itself for more than 3 seconds, there must be a way to stop it or turn it down without changing the system volume.",
    ],
  ),
  criterion(
    "1.4.3",
    "AA",
    [
      "Contraste (mínimo)",
      "El texto necesita un contraste de 4,5:1, o de 3:1 si es grande. Revisa a mano el texto sobre fotos y degradados.",
    ],
    [
      "Contrast (Minimum)",
      "Text needs a contrast of 4.5:1, or 3:1 if it is large. Check text over photos and gradients by hand.",
    ],
  ),
  criterion(
    "1.4.4",
    "AA",
    [
      "Cambio de tamaño del texto",
      "Amplía el texto al 200 %. Nada debe cortarse, taparse ni dejar de funcionar.",
    ],
    ["Resize Text", "Enlarge the text to 200%. Nothing may be cut off, covered or stop working."],
  ),
  criterion(
    "1.4.5",
    "AA",
    [
      "Imágenes de texto",
      "Busca textos metidos dentro de imágenes. Solo valen si son imprescindibles, como un logotipo, o si se pueden personalizar.",
    ],
    [
      "Images of Text",
      "Look for text inside images. It is only acceptable when essential, such as a logo, or when it can be customised.",
    ],
  ),
  criterion(
    "1.4.10",
    "AA",
    [
      "Reajuste del contenido",
      "Con una ventana de 320 píxeles de ancho (o 1280 al 400 %), debe leerse todo sin desplazarse en horizontal. Se exceptúan mapas, tablas y similares.",
    ],
    [
      "Reflow",
      "In a 320-pixel-wide window (or 1280 at 400%), everything must be readable without horizontal scrolling. Maps, tables and the like are exempt.",
    ],
  ),
  criterion(
    "1.4.11",
    "AA",
    [
      "Contraste no textual",
      "Los bordes de campos y botones, los iconos con significado y los gráficos necesitan un contraste de 3:1 con lo que los rodea.",
    ],
    [
      "Non-text Contrast",
      "Field and button boundaries, meaningful icons and charts need a 3:1 contrast against what surrounds them.",
    ],
  ),
  criterion(
    "1.4.12",
    "AA",
    [
      "Espaciado del texto",
      "Aumenta el espacio entre líneas (1,5), párrafos (2), letras (0,12) y palabras (0,16 veces el tamaño de letra). No debe perderse contenido.",
    ],
    [
      "Text Spacing",
      "Increase line (1.5), paragraph (2), letter (0.12) and word (0.16 times the font size) spacing. No content may be lost.",
    ],
  ),
  criterion(
    "1.4.13",
    "AA",
    [
      "Contenido al pasar el ratón o recibir el foco",
      "Lo que aparece al pasar el ratón o con el teclado debe poder cerrarse sin moverse, permitir llevar el puntero encima y no desaparecer solo.",
    ],
    [
      "Content on Hover or Focus",
      "Content that appears on hover or focus must be dismissible without moving, allow the pointer over it and not vanish by itself.",
    ],
  ),
  criterion(
    "2.1.1",
    "A",
    [
      "Teclado",
      "Usa toda la página sin ratón, incluidos menús, ventanas y formularios. Todo lo que se hace con el ratón debe poder hacerse con el teclado.",
    ],
    [
      "Keyboard",
      "Use the whole page without a mouse, including menus, dialogs and forms. Anything the mouse can do must be possible with the keyboard.",
    ],
  ),
  criterion(
    "2.1.2",
    "A",
    [
      "Sin trampas para el teclado",
      "Entra con el tabulador en vídeos, editores, mapas y ventanas. Siempre debes poder salir usando solo el teclado.",
    ],
    [
      "No Keyboard Trap",
      "Tab into videos, editors, maps and dialogs. You must always be able to leave using only the keyboard.",
    ],
  ),
  criterion(
    "2.1.4",
    "A",
    [
      "Atajos de una sola tecla",
      "Si hay atajos de una letra, un número o un signo, deben poder desactivarse, cambiarse o funcionar solo con el foco en su componente.",
    ],
    [
      "Character Key Shortcuts",
      "Shortcuts using a single letter, number or symbol must be possible to turn off, remap or limit to when their component has focus.",
    ],
  ),
  criterion(
    "2.2.1",
    "A",
    [
      "Tiempo ajustable",
      "Si hay límites de tiempo, como una sesión que caduca, se debe poder quitarlos, ajustarlos o ampliarlos antes de que acaben.",
    ],
    [
      "Timing Adjustable",
      "If there are time limits, such as an expiring session, users must be able to turn them off, adjust them or extend them in time.",
    ],
  ),
  criterion(
    "2.2.2",
    "A",
    [
      "Pausar, detener, ocultar",
      "Carruseles, animaciones de más de 5 segundos y contenido que se actualiza solo deben poder pausarse, detenerse u ocultarse.",
    ],
    [
      "Pause, Stop, Hide",
      "Carousels, animations longer than 5 seconds and auto-updating content must be possible to pause, stop or hide.",
    ],
  ),
  criterion(
    "2.3.1",
    "A",
    [
      "Tres destellos o por debajo del umbral",
      "Nada debe parpadear más de tres veces por segundo, salvo que el destello sea muy pequeño o tenue. Mira vídeos y animaciones.",
    ],
    [
      "Three Flashes or Below Threshold",
      "Nothing may flash more than three times per second unless the flash is very small or dim. Check videos and animations.",
    ],
  ),
  criterion(
    "2.4.1",
    "A",
    [
      "Saltar bloques",
      "Debe poder evitarse lo que se repite en todas las páginas, por ejemplo con un enlace «Saltar al contenido» que funcione.",
    ],
    [
      "Bypass Blocks",
      "There must be a way past content repeated on every page, for example a working “Skip to content” link.",
    ],
  ),
  criterion(
    "2.4.2",
    "A",
    [
      "Página con título",
      "Lee el título de la pestaña en cada página. Debe decir de qué trata esa página.",
    ],
    ["Page Titled", "Read the tab title on each page. It must say what that page is about."],
  ),
  criterion(
    "2.4.3",
    "A",
    [
      "Orden del foco",
      "Recorre la página con el tabulador. El orden debe tener sentido, también al abrir y cerrar ventanas y menús.",
    ],
    [
      "Focus Order",
      "Tab through the page. The order must make sense, also when opening and closing dialogs and menus.",
    ],
  ),
  criterion(
    "2.4.4",
    "A",
    [
      "Propósito de los enlaces (en su contexto)",
      "Cada enlace debe dejar claro adónde lleva, por su texto o por la frase en la que está. Desconfía de los «Leer más» repetidos.",
    ],
    [
      "Link Purpose (In Context)",
      "Each link must make its destination clear from its text or the sentence around it. Be wary of repeated “Read more” links.",
    ],
  ),
  criterion(
    "2.4.5",
    "AA",
    [
      "Varias vías",
      "Debe haber al menos dos formas de llegar a cada página, como menú, buscador o mapa web. Los pasos de un proceso se exceptúan.",
    ],
    [
      "Multiple Ways",
      "There must be at least two ways to reach each page, such as a menu, search or site map. Steps in a process are exempt.",
    ],
  ),
  criterion(
    "2.4.6",
    "AA",
    [
      "Encabezados y etiquetas",
      "Lee solo los títulos y las etiquetas de los campos. Deben describir bien lo que viene después.",
    ],
    [
      "Headings and Labels",
      "Read only the headings and field labels. They must describe what follows.",
    ],
  ),
  criterion(
    "2.4.7",
    "AA",
    [
      "Foco visible",
      "Recorre la página con el tabulador. En todo momento debe verse en qué elemento estás.",
    ],
    ["Focus Visible", "Tab through the page. You must always be able to see where you are."],
  ),
  criterion(
    "2.4.11",
    "AA",
    [
      "Foco no tapado (mínimo)",
      "Al avanzar con el tabulador, las cabeceras fijas, los avisos de cookies o los chats no deben tapar por completo el elemento en el que estás.",
    ],
    [
      "Focus Not Obscured (Minimum)",
      "As you tab, sticky headers, cookie banners or chat widgets must not completely cover the element you are on.",
    ],
  ),
  criterion(
    "2.5.1",
    "A",
    [
      "Gestos del puntero",
      "Lo que se hace con dos dedos o siguiendo un trazo, como ampliar un mapa o pasar un carrusel, debe poder hacerse también con un toque simple.",
    ],
    [
      "Pointer Gestures",
      "Anything done with two fingers or along a path, such as zooming a map or swiping a carousel, must also work with a simple tap.",
    ],
  ),
  criterion(
    "2.5.2",
    "A",
    [
      "Cancelación del puntero",
      "Pulsa un botón y, sin soltar, aparta el puntero. La acción no debe ejecutarse, o debe poder deshacerse.",
    ],
    [
      "Pointer Cancellation",
      "Press a button and move the pointer away before releasing. The action must not run, or must be undoable.",
    ],
  ),
  criterion(
    "2.5.3",
    "A",
    [
      "Etiqueta en el nombre",
      "El nombre que lee el lector de pantalla debe contener el texto que se ve en el botón, enlace o campo.",
    ],
    [
      "Label in Name",
      "The name a screen reader announces must contain the text shown on the button, link or field.",
    ],
  ),
  criterion(
    "2.5.4",
    "A",
    [
      "Activación por movimiento",
      "Si algo se activa agitando o inclinando el dispositivo, debe haber también un control normal y poder desactivarse el movimiento.",
    ],
    [
      "Motion Actuation",
      "If shaking or tilting the device triggers something, there must also be a regular control and a way to turn motion off.",
    ],
  ),
  criterion(
    "2.5.7",
    "AA",
    [
      "Movimientos de arrastre",
      "Lo que se hace arrastrando, como ordenar una lista o mover un deslizador, debe poder hacerse también con toques simples.",
    ],
    [
      "Dragging Movements",
      "Anything done by dragging, such as sorting a list or moving a slider, must also be possible with simple taps.",
    ],
  ),
  criterion(
    "2.5.8",
    "AA",
    [
      "Tamaño del objetivo (mínimo)",
      "Botones y enlaces deben medir al menos 24 por 24 píxeles o tener espacio suficiente alrededor. Los enlaces dentro de una frase se exceptúan.",
    ],
    [
      "Target Size (Minimum)",
      "Buttons and links must be at least 24 by 24 pixels or have enough space around them. Links within a sentence are exempt.",
    ],
  ),
  criterion(
    "3.1.1",
    "A",
    [
      "Idioma de la página",
      "El idioma indicado en el código (atributo lang) debe ser el idioma real de la página.",
    ],
    [
      "Language of Page",
      "The language set in the code (lang attribute) must be the page's actual language.",
    ],
  ),
  criterion(
    "3.1.2",
    "AA",
    [
      "Idioma de las partes",
      "Las frases en otro idioma deben llevar su propio atributo lang. No hace falta en nombres propios ni palabras ya adoptadas.",
    ],
    [
      "Language of Parts",
      "Passages in another language need their own lang attribute. Proper names and borrowed words do not.",
    ],
  ),
  criterion(
    "3.2.1",
    "A",
    [
      "Al recibir el foco",
      "Llegar a un elemento con el tabulador no debe abrir ventanas, enviar formularios ni cambiar de página.",
    ],
    [
      "On Focus",
      "Reaching an element with Tab must not open windows, submit forms or change the page.",
    ],
  ),
  criterion(
    "3.2.2",
    "A",
    [
      "Al introducir datos",
      "Escribir en un campo o elegir una opción no debe cambiar de página ni enviar nada sin haber avisado antes.",
    ],
    [
      "On Input",
      "Typing in a field or choosing an option must not change the page or submit anything without prior warning.",
    ],
  ),
  criterion(
    "3.2.3",
    "AA",
    [
      "Navegación coherente",
      "Compara varias páginas. Los menús que se repiten deben mantener el mismo orden.",
    ],
    ["Consistent Navigation", "Compare several pages. Repeated menus must keep the same order."],
  ),
  criterion(
    "3.2.4",
    "AA",
    [
      "Identificación coherente",
      "Compara varias páginas. Lo que hace lo mismo debe llamarse igual y tener el mismo icono con el mismo texto.",
    ],
    [
      "Consistent Identification",
      "Compare several pages. Things that do the same must have the same name, and icons the same text.",
    ],
  ),
  criterion(
    "3.2.6",
    "A",
    [
      "Ayuda coherente",
      "Si el contacto, el chat o la ayuda se repiten en varias páginas, deben aparecer siempre en el mismo orden respecto al resto.",
    ],
    [
      "Consistent Help",
      "If contact details, chat or help are repeated across pages, they must appear in the same order relative to the rest.",
    ],
  ),
  criterion(
    "3.3.1",
    "A",
    [
      "Identificación de errores",
      "Deja campos vacíos o mal rellenados. El error debe explicarse con texto y decir qué campo falla.",
    ],
    [
      "Error Identification",
      "Leave fields empty or fill them in wrongly. The error must be described in text and say which field is wrong.",
    ],
  ),
  criterion(
    "3.3.2",
    "A",
    [
      "Etiquetas o instrucciones",
      "Cada campo debe decir qué hay que escribir, cuáles son obligatorios y qué formato se espera.",
    ],
    [
      "Labels or Instructions",
      "Each field must say what to enter, which ones are required and what format is expected.",
    ],
  ),
  criterion(
    "3.3.3",
    "AA",
    [
      "Sugerencias ante errores",
      "Cuando se sabe cómo corregir un error, el mensaje debe decirlo, por ejemplo «usa el formato 31/12/2026».",
    ],
    [
      "Error Suggestion",
      "When the fix for an error is known, the message must give it, for example “use the format 31/12/2026”.",
    ],
  ),
  criterion(
    "3.3.4",
    "AA",
    [
      "Prevención de errores (legales, financieros, datos)",
      "Antes de comprar, firmar o borrar datos, debe poder revisarse, corregirse o deshacerse. Compruébalo solo en un entorno de pruebas.",
    ],
    [
      "Error Prevention (Legal, Financial, Data)",
      "Before buying, signing or deleting data, users must be able to review, correct or undo. Only check this in a test environment.",
    ],
  ),
  criterion(
    "3.3.7",
    "A",
    [
      "Entrada redundante",
      "En un proceso de varios pasos no debe pedirse dos veces el mismo dato, salvo que se rellene solo, se pueda elegir o sea necesario repetirlo.",
    ],
    [
      "Redundant Entry",
      "A multi-step process must not ask for the same information twice unless it is filled in, can be selected or must be re-entered.",
    ],
  ),
  criterion(
    "3.3.8",
    "AA",
    [
      "Autenticación accesible (mínimo)",
      "Para entrar no debe hacer falta memorizar, copiar a mano ni resolver acertijos. Debe poder pegarse la contraseña y usarse un gestor.",
    ],
    [
      "Accessible Authentication (Minimum)",
      "Signing in must not require memorising, transcribing or solving puzzles. Pasting passwords and using a manager must work.",
    ],
  ),
  criterion(
    "4.1.2",
    "A",
    [
      "Nombre, función, valor",
      "Usa botones, menús y pestañas con un lector de pantalla. Debe decir qué es cada uno, cómo se llama y si está abierto, marcado o elegido.",
    ],
    [
      "Name, Role, Value",
      "Use buttons, menus and tabs with a screen reader. It must say what each one is, its name and whether it is open, checked or selected.",
    ],
  ),
  criterion(
    "4.1.3",
    "AA",
    [
      "Mensajes de estado",
      "Los avisos como «Añadido al carrito» o «3 resultados» debe leerlos el lector de pantalla sin mover el foco.",
    ],
    [
      "Status Messages",
      "Messages such as “Added to basket” or “3 results” must be announced by a screen reader without moving focus.",
    ],
  ),
];
