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
