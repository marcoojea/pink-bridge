import type { CriterionReview, CriterionStatus } from "./criteria.js";
import type { Language } from "./i18n.js";

export interface ScreenReaderTest {
  readonly id: string;
  readonly text: Readonly<Record<Language, { readonly name: string; readonly check: string }>>;
}

function test(
  id: string,
  es: readonly [name: string, check: string],
  en: readonly [name: string, check: string],
): ScreenReaderTest {
  return {
    id,
    text: { es: { name: es[0], check: es[1] }, en: { name: en[0], check: en[1] } },
  };
}

/** Pruebas que hace una persona escuchando la página con VoiceOver (Mac) o NVDA (Windows). */
export const SCREEN_READER_TESTS: readonly ScreenReaderTest[] = [
  test(
    "sr-title",
    [
      "Al entrar se sabe dónde estás",
      "Enciende VoiceOver (Cmd+F5) o NVDA (Ctrl+Alt+N) y recarga la página. Lo primero que oyes debe decir de qué va, en su idioma y con la pronunciación correcta.",
    ],
    [
      "You know where you are on arrival",
      "Turn on VoiceOver (Cmd+F5) or NVDA (Ctrl+Alt+N) and reload the page. The first thing you hear should say what it is about, with the right language and pronunciation.",
    ],
  ),
  test(
    "sr-headings",
    [
      "Los títulos sirven de índice",
      "Recorre solo los títulos: en VoiceOver, Ctrl+Opción+U y elige Encabezados; en NVDA, tecla H. Leídos seguidos deben resumir la página, sin saltos ni títulos vacíos.",
    ],
    [
      "Headings work as an index",
      "Browse headings only: in VoiceOver press Ctrl+Option+U and pick Headings; in NVDA press H. Read in order they should summarise the page, with no gaps or empty headings.",
    ],
  ),
  test(
    "sr-landmarks",
    [
      "Se puede saltar al contenido",
      "Salta entre zonas: en VoiceOver, Ctrl+Opción+U y elige Puntos de referencia; en NVDA, tecla D. Debes llegar al contenido principal y distinguir menú, contenido y pie.",
    ],
    [
      "You can jump to the content",
      "Jump between regions: in VoiceOver press Ctrl+Option+U and pick Landmarks; in NVDA press D. You should reach the main content and tell menu, content and footer apart.",
    ],
  ),
  test(
    "sr-links",
    [
      "Enlaces y botones se entienden solos",
      "Abre la lista de enlaces (VoiceOver: Ctrl+Opción+U; NVDA: Insert+F7). Cada nombre debe decir a dónde lleva sin leer lo de alrededor: nada de «aquí» o «leer más» repetidos.",
    ],
    [
      "Links and buttons make sense alone",
      "Open the links list (VoiceOver: Ctrl+Option+U; NVDA: Insert+F7). Each name should say where it goes without its surroundings: no repeated “here” or “read more”.",
    ],
  ),
  test(
    "sr-reading",
    [
      "Se oye todo, en orden",
      "Lee la página entera (VoiceOver: Ctrl+Opción+A; NVDA: Insert+flecha abajo). El orden debe tener sentido, las imágenes decirse con palabras útiles y nada visible debe faltar.",
    ],
    [
      "Everything is read, in order",
      "Read the whole page (VoiceOver: Ctrl+Option+A; NVDA: Insert+Down arrow). The order should make sense, images should be described usefully and nothing visible should be missing.",
    ],
  ),
  test(
    "sr-forms",
    [
      "Los formularios se rellenan sin mirar",
      "Con la pantalla apagada o sin mirarla, rellena un formulario con Tab. Cada campo debe anunciar su nombre, si es obligatorio y, al fallar, qué está mal. Usa datos inventados.",
    ],
    [
      "Forms can be filled without looking",
      "Without looking at the screen, fill in a form using Tab. Each field should announce its name, whether it is required and, on error, what is wrong. Use made-up data.",
    ],
  ),
  test(
    "sr-dialogs",
    [
      "Menús y ventanas se anuncian",
      "Abre cada menú, acordeón y ventana con Intro. Debe decirse que se ha abierto, se debe leer su contenido y, al cerrar, volver al botón que lo abrió.",
    ],
    [
      "Menus and dialogs are announced",
      "Open each menu, accordion and dialog with Enter. It should be announced as open, its content read and, on close, focus should return to the button that opened it.",
    ],
  ),
  test(
    "sr-status",
    [
      "Los avisos se oyen solos",
      "Haz algo que muestre un mensaje sin cambiar de página (buscar, añadir, guardar). Debe oírse sin que tengas que ir a buscarlo.",
    ],
    [
      "Messages are heard on their own",
      "Do something that shows a message without changing page (search, add, save). It should be heard without you having to go and find it.",
    ],
  ),
];

export interface ScreenReaderResult {
  readonly criterion: ScreenReaderTest;
  /** Sin nadie que lo haya probado, «sin comprobar»: la revisión automática no escucha. */
  readonly status: CriterionStatus;
  readonly review: CriterionReview | undefined;
}

export function screenReaderResults(reviews: readonly CriterionReview[]): ScreenReaderResult[] {
  return SCREEN_READER_TESTS.map((criterion) => {
    const review = reviews.find((item) => item.criterion === criterion.id);
    return { criterion, review, status: review?.status ?? "not_checked" };
  });
}
