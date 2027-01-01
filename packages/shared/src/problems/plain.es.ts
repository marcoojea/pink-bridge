/** Explicación de una regla para quien no sabe programar. */
export interface PlainText {
  readonly title: string;
  readonly what: string;
  readonly fix: string;
  /** Cómo se percibe ahora y cómo sería arreglado: un ejemplo general, no el arreglo de esa web. */
  readonly example?: {
    readonly sense: "heard" | "seen" | "outline";
    readonly now: string;
    readonly fixed: string;
  };
}

export const PLAIN_ES: Readonly<Partial<Record<string, PlainText>>> = {
  "button-name": {
    title: "Un botón no dice para qué sirve",
    what: "Quien no ve la pantalla llega a este botón y no sabe qué hace.",
    fix: "Ponle un nombre que diga lo que hace, como «Buscar» o «Cerrar».",
    example: { sense: "heard", now: "«Botón»", fixed: "«Buscar, botón»" },
  },
  "image-alt": {
    title: "Una imagen no tiene descripción",
    what: "Quien no puede ver la imagen no sabe qué hay en ella.",
    fix: "Escribe una frase corta que cuente qué se ve. Si es solo un adorno, márcala como decorativa.",
    example: { sense: "heard", now: "«Imagen»", fixed: "«Hogaza de pan recién hecha»" },
  },
  "color-contrast": {
    title: "Un texto casi no se ve",
    what: "El color del texto se parece demasiado al del fondo. Cuesta leerlo a pleno sol o con poca vista.",
    fix: "Separa más los dos colores: oscurece uno o aclara el otro.",
    example: {
      sense: "seen",
      now: "Texto y fondo parecidos",
      fixed: "Texto que se distingue bien",
    },
  },
  "link-name": {
    title: "Un enlace no dice adónde lleva",
    what: "Quien no ve la pantalla oye que hay un enlace, pero no adónde va.",
    fix: "Añádele un texto que diga adónde lleva.",
    example: { sense: "heard", now: "«Enlace»", fixed: "«Ver los encargos, enlace»" },
  },
  "heading-order": {
    title: "Los títulos están desordenados",
    what: "Quien no ve la pantalla salta de título en título, como en un índice. Aquí falta un nivel y el índice se rompe.",
    fix: "Ordena los títulos sin saltarte ningún nivel.",
    example: { sense: "outline", now: "Se salta un nivel", fixed: "Título 1, título 2, título 3" },
  },
  label: {
    title: "Un campo no dice qué hay que escribir",
    what: "Quien no ve la pantalla llega al campo y no sabe qué dato se le pide.",
    fix: "Pon una etiqueta junto al campo y únela a él.",
    example: {
      sense: "heard",
      now: "«Cuadro de texto»",
      fixed: "«Correo electrónico, cuadro de texto»",
    },
  },
  "select-name": {
    title: "Un desplegable no dice para qué es",
    what: "Quien no ve la pantalla oye las opciones, pero no qué está eligiendo.",
    fix: "Pon una etiqueta junto al desplegable y únela a él.",
    example: { sense: "heard", now: "«Desplegable»", fixed: "«Provincia, desplegable»" },
  },
  "html-has-lang": {
    title: "La página no dice en qué idioma está",
    what: "Un lector de pantalla puede leerla con el acento de otro idioma.",
    fix: "Indica el idioma de la página en el código. Es un cambio pequeño.",
  },
  "document-title": {
    title: "La página no tiene título",
    what: "Con varias pestañas abiertas, no se sabe cuál es esta.",
    fix: "Dale un título corto que diga qué página es.",
  },
  "meta-viewport": {
    title: "La página no deja ampliar",
    what: "Quien ve poco no puede agrandar el texto con los dedos.",
    fix: "Quita el bloqueo del zoom.",
  },
  "target-size": {
    title: "Un botón o enlace es demasiado pequeño",
    what: "Es fácil fallar al pulsarlo, sobre todo en el móvil o con temblor en las manos.",
    fix: "Hazlo más grande o sepáralo de los demás.",
  },
  "frame-title": {
    title: "Un contenido incrustado no dice qué es",
    what: "Quien no ve la pantalla no sabe si le interesa entrar.",
    fix: "Ponle un título, como «Mapa de la tienda».",
  },
  "landmark-one-main": {
    title: "Parte de la página queda suelta",
    what: "Quien usa un lector de pantalla no puede saltar directamente a ella.",
    fix: "Marca en el código las zonas de la página: cabecera, contenido y pie.",
  },
  region: {
    title: "Parte de la página queda suelta",
    what: "Quien usa un lector de pantalla no puede saltar directamente a ella.",
    fix: "Marca en el código las zonas de la página: cabecera, contenido y pie.",
  },
  "page-has-heading-one": {
    title: "Falta el título principal",
    what: "Quien salta de título en título no encuentra el comienzo de la página.",
    fix: "Pon un título principal al empezar el contenido.",
  },
  list: {
    title: "Una lista está mal montada",
    what: "Un lector de pantalla no puede decir cuántos elementos tiene.",
    fix: "Marca la lista y sus elementos como tales en el código.",
  },
  listitem: {
    title: "Una lista está mal montada",
    what: "Un lector de pantalla no puede decir cuántos elementos tiene.",
    fix: "Marca la lista y sus elementos como tales en el código.",
  },
  "skip-link": {
    title: "El enlace para saltar al contenido no funciona",
    what: "Quien usa el teclado lo pulsa para saltarse el menú, pero no le lleva a ningún sitio.",
    fix: "Haz que apunte al contenido principal y que ese destino exista en la página.",
  },
  "nested-interactive": {
    title: "Hay un botón o enlace dentro de otro",
    what: "Quien usa el teclado o un lector de pantalla puede no llegar al de dentro.",
    fix: "Sepáralos: cada botón o enlace debe ir por su cuenta.",
  },
  "landmark-unique": {
    title: "Dos zonas de la página se llaman igual",
    what: "Quien no ve la pantalla salta de zona en zona y no puede distinguirlas.",
    fix: "Dale a cada una un nombre distinto, como «Menú principal» y «Menú del pie».",
  },
  "frame-tested": {
    title: "Un contenido incrustado no se pudo revisar",
    what: "Es una parte que viene de otra página, como un vídeo o un mapa. No sabemos si tiene problemas.",
    fix: "Pide a una persona que la revise a mano.",
  },
  "frame-title-unique": {
    title: "Dos contenidos incrustados se llaman igual",
    what: "Quien no ve la pantalla no sabe cuál es cuál, por ejemplo entre dos vídeos.",
    fix: "Dale a cada uno un título distinto que diga qué contiene.",
  },
  "empty-heading": {
    title: "Un título está vacío",
    what: "Quien no ve la pantalla llega a un título que no dice nada.",
    fix: "Escribe el texto que falta o quita el título.",
  },
  "image-redundant-alt": {
    title: "La descripción de una imagen repite el texto de al lado",
    what: "Quien no ve la pantalla oye lo mismo dos veces.",
    fix: "Deja vacía la descripción de la imagen si el texto ya lo dice todo.",
  },
  "aria-allowed-role": {
    title: "Un elemento se presenta como algo que no es",
    what: "Un lector de pantalla puede anunciarlo mal y confundir a quien lo usa.",
    fix: "Usa el elemento que corresponde, por ejemplo un botón de verdad, o quita el atributo «role».",
  },
  "definition-list": {
    title: "Una lista de términos está mal construida",
    what: "Un lector de pantalla no puede decir qué explicación va con cada término.",
    fix: "Dentro de la lista, deja solo los términos y sus explicaciones.",
  },
  "aria-valid-attr-value": {
    title: "Una indicación para lectores de pantalla está mal escrita",
    what: "El lector de pantalla no la entiende, así que esa ayuda se pierde.",
    fix: "Corrige el valor del atributo. Si apunta a otro elemento, comprueba que existe.",
  },
  "aria-prohibited-attr": {
    title: "Una indicación para lectores de pantalla está donde no se permite",
    what: "Muchos lectores de pantalla la ignoran, así que esa ayuda se pierde.",
    fix: "Quítala o ponla en un elemento que la admita, como un botón o un enlace.",
  },
  "form-field-multiple-labels": {
    title: "Un campo tiene varias etiquetas",
    what: "Un lector de pantalla puede leer solo una, y quien escucha se pierde el resto.",
    fix: "Deja una sola etiqueta con todo el texto.",
  },
  "video-caption": {
    title: "Un vídeo no tiene subtítulos",
    what: "Quien no oye, o lo ve sin sonido, se pierde lo que se dice.",
    fix: "Añade subtítulos al vídeo. Si no tiene sonido o es solo un adorno, no hacen falta.",
  },
  "scrollable-region-focusable": {
    title: "Una zona con desplazamiento no funciona con el teclado",
    what: "Quien no usa ratón no puede moverse por ella y se pierde lo que queda oculto.",
    fix: "Haz que se pueda llegar a esa zona con el tabulador.",
  },
  "aria-hidden-focus": {
    title: "Hay un control oculto al que se llega con el teclado",
    what: "Quien usa un lector de pantalla cae en él y no oye nada.",
    fix: "Si está oculto, que tampoco reciba el foco. Si hace falta, muéstralo a todo el mundo.",
  },
  "link-in-text-block": {
    title: "Un enlace se confunde con el texto",
    what: "Solo cambia el color. Quien no distingue bien los colores no ve que hay un enlace.",
    fix: "Subraya los enlaces que van dentro de un texto.",
  },
  "svg-img-alt": {
    title: "Un dibujo no tiene descripción",
    what: "Quien no puede verlo no sabe qué representa.",
    fix: "Escribe una frase corta que cuente qué se ve. Si es solo un adorno, márcalo como decorativo.",
  },
  "role-img-alt": {
    title: "Un elemento que hace de imagen no tiene descripción",
    what: "Quien no puede verlo no sabe qué representa.",
    fix: "Escribe una frase corta que cuente qué se ve. Si es solo un adorno, márcalo como decorativo.",
  },
  "input-button-name": {
    title: "Un botón de formulario no dice para qué sirve",
    what: "Quien no ve la pantalla llega a este botón y no sabe qué hace.",
    fix: "Ponle un texto que diga lo que hace, como «Enviar».",
  },
  "aria-command-name": {
    title: "Un control no dice para qué sirve",
    what: "Quien no ve la pantalla llega a él y no sabe qué hace.",
    fix: "Ponle un nombre que diga lo que hace.",
  },
  "aria-input-field-name": {
    title: "Un campo no dice qué hay que poner",
    what: "Quien no ve la pantalla llega al campo y no sabe qué escribir o elegir.",
    fix: "Ponle una etiqueta que diga qué se pide.",
  },
  "aria-dialog-name": {
    title: "Una ventana emergente no tiene nombre",
    what: "Quien no ve la pantalla no sabe qué ventana se ha abierto.",
    fix: "Ponle un título que diga para qué es.",
  },
  "aria-required-children": {
    title: "A un grupo de controles le faltan piezas",
    what: "Un lector de pantalla lo anuncia como una lista o un menú, pero dentro no encuentra lo que espera.",
    fix: "Marca cada elemento del grupo como lo que es, o quita la marca del grupo.",
  },
  "aria-required-parent": {
    title: "Un control está fuera de su grupo",
    what: "Un lector de pantalla no puede decir a qué lista o menú pertenece.",
    fix: "Mételo dentro de su grupo, o quítale esa marca.",
  },
  "label-content-name-mismatch": {
    title: "El nombre de un control no coincide con lo que se lee",
    what: "Quien maneja la web con la voz dice lo que ve, y el control no responde.",
    fix: "Haz que el nombre interno incluya el texto que se ve.",
  },
  tabindex: {
    title: "El orden al avanzar con el teclado está forzado",
    what: "Al pulsar el tabulador, el foco salta de un sitio a otro sin seguir la página.",
    fix: "Quita ese orden a mano y deja que siga el de la página.",
  },
  "dialog-focus": {
    title: "La ventana se abre pero no recibe el foco",
    what: "Quien usa teclado o lector de pantalla no se entera de que se ha abierto algo.",
    fix: "Lleva el foco a la ventana al abrirla.",
  },
  "dialog-escape": {
    title: "La ventana no se cierra con Escape",
    what: "Quien usa teclado puede quedarse atrapado dentro.",
    fix: "Haz que Escape cierre la ventana.",
  },
  "form-error-silent": {
    title: "Los errores del formulario no se anuncian",
    what: "Quien no ve la pantalla no sabe qué ha fallado ni dónde.",
    fix: "Di qué campo falla y anúncialo.",
  },
  "reflow-horizontal-scroll": {
    title: "La página no cabe en una pantalla estrecha",
    what: "Con el zoom alto o un móvil pequeño hay que arrastrar de lado para leer.",
    fix: "Haz que el contenido se ajuste al ancho.",
  },
  "text-spacing-clipped": {
    title: "El texto se corta al separarlo más",
    what: "Quien necesita más espacio entre letras o líneas pierde texto.",
    fix: "Deja que la caja crezca con el texto.",
  },
  "text-resize-clipped": {
    title: "El texto se corta al agrandarlo",
    what: "Quien necesita letra grande no puede leerlo entero.",
    fix: "Deja que la caja crezca con el texto.",
  },
  "keyboard-trap": {
    title: "El teclado se queda atascado",
    what: "Quien no usa ratón llega hasta aquí y no puede seguir ni usar el resto de la página.",
    fix: "Haz que el tabulador salga de este elemento como de cualquier otro.",
  },
  "keyboard-focus-visible": {
    title: "No se ve dónde está el teclado",
    what: "Al avanzar con el tabulador, nada cambia en pantalla: no se sabe qué se va a pulsar.",
    fix: "Pon un borde bien visible al elemento cuando recibe el foco.",
  },
  "keyboard-unreachable": {
    title: "Hay algo que solo funciona con el ratón",
    what: "Se puede pulsar, pero el tabulador no llega. Quien usa el teclado no puede usarlo.",
    fix: "Haz que sea un botón o un enlace de verdad.",
  },
  "keyboard-order": {
    title: "El teclado salta hacia atrás",
    what: "El tabulador va a algo que está antes en la página. Puede despistar a quien la recorre.",
    fix: "Ordena el contenido por dentro igual que se ve. Si el salto tiene sentido, déjalo así.",
  },
  "qa-resource-error": {
    title: "Hay archivos de la página que no cargan",
    what: "Puede faltar una imagen, un estilo o una función.",
    fix: "Pide a quien lleva la web que corrija o quite esos archivos. La lista está en los detalles técnicos.",
  },
  "qa-console-error": {
    title: "El navegador avisa de errores internos",
    what: "Puede que no se note nada o que algo de la página no funcione.",
    fix: "Pide a quien lleva la web que los revise. La lista está en los detalles técnicos.",
  },
  "qa-broken-link": {
    title: "Un enlace no funciona",
    what: "Lleva a una página que da error.",
    fix: "Corrige la dirección o quita el enlace.",
  },
  "qa-page-unreachable": {
    title: "Una página no se pudo revisar",
    what: "No cargó bien, así que no sabemos si tiene problemas.",
    fix: "Comprueba que la página abre y vuelve a revisarla.",
  },
};
