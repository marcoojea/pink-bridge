import type {
  AnalysisStage,
  AnalysisStatus,
  AnalysisSummary,
  FindingKind,
  Impact,
  ReviewStatus,
  ViewportName,
} from "@pink-bridge/shared";

/** Plural sencillo: count(1, "problema", "problemas") → "1 problema". */
export function count(value: number, singular: string, plural: string): string {
  return `${String(value)} ${value === 1 ? singular : plural}`;
}

const impacts: Readonly<Record<Impact, string>> = {
  critical: "Crítico",
  serious: "Grave",
  moderate: "Moderado",
  minor: "Menor",
  unknown: "Sin clasificar",
};

/** Qué significa cada gravedad, para quien no conoce la escala. */
const impactHelp: Readonly<Record<Impact, string>> = {
  critical: "Impide usar esa parte de la página.",
  serious: "Dificulta mucho usarla.",
  moderate: "Molesta, pero se puede usar.",
  minor: "Pequeño detalle que conviene corregir.",
  unknown: "La herramienta no ha podido valorar su gravedad.",
};

const statuses: Readonly<Record<AnalysisStatus, string>> = {
  queued: "En cola",
  running: "En curso",
  completed: "Completada",
  failed: "No completada",
};

const stages: Readonly<Record<AnalysisStage, string>> = {
  validating: "Comprobando la dirección",
  preparing_browser: "Abriendo la página en un navegador aislado",
  navigating: "Cargando la página",
  running_checks: "Buscando problemas de accesibilidad",
  processing_results: "Ordenando los resultados",
  saving_report: "Guardando la revisión",
  completed: "Revisión terminada",
};

const kinds: Readonly<Record<FindingKind, string>> = {
  automatic: "Problema automático",
  needs_review: "Para revisar a mano",
};

const reviewStatuses: Readonly<Record<ReviewStatus, string>> = {
  pending: "Sin revisar",
  reviewed: "Revisado",
  accepted: "Aceptado, no se corrige",
  fixed: "Corregido (sin verificar)",
};

const viewports: Readonly<Record<ViewportName, string>> = {
  mobile: "móvil",
  tablet: "tablet",
  desktop: "escritorio",
};

/**
 * Nombres sencillos de las reglas de axe más habituales. Lo que no esté aquí se muestra
 * con su nombre técnico, que sigue siendo útil para quien desarrolla.
 */
const ruleNames: Readonly<Record<string, string>> = {
  "image-alt": "Imagen sin descripción",
  "button-name": "Botón sin nombre",
  "link-name": "Enlace sin texto",
  "color-contrast": "Texto con poco contraste",
  "heading-order": "Títulos en desorden",
  label: "Campo sin etiqueta",
  "html-has-lang": "Página sin idioma indicado",
  "document-title": "Página sin título",
  list: "Lista mal construida",
  region: "Contenido fuera de regiones",
  "landmark-one-main": "Falta el contenido principal",
  "page-has-heading-one": "Falta el título principal",
  "duplicate-id": "Identificadores repetidos",
  "aria-allowed-attr": "Atributo ARIA no permitido",
};

/** Frase de resumen en lenguaje llano: lo primero que debe leer quien llega a la revisión. */
function summarySentence(summary: AnalysisSummary | null): string {
  if (summary === null) {
    return "Todavía no hay resultados.";
  }
  const { automaticFindings, needsReview, byImpact } = summary;
  if (automaticFindings === 0 && needsReview === 0) {
    return "No hemos encontrado problemas automáticos. Eso no garantiza que la página sea accesible: algunas comprobaciones necesitan revisión a mano.";
  }
  const parts: string[] = [];
  if (automaticFindings > 0) {
    parts.push(
      `Hemos encontrado ${count(automaticFindings, "problema automático", "problemas automáticos")}.`,
    );
    const severe = byImpact.critical + byImpact.serious;
    if (severe > 0) {
      parts.push(
        `${count(severe, "es crítico o grave", "son críticos o graves")}. Empieza por ${severe === 1 ? "él" : "ellos"}.`,
      );
    }
  }
  if (needsReview > 0) {
    parts.push(
      `Además, ${count(needsReview, "punto necesita", "puntos necesitan")} que lo revise una persona.`,
    );
  }
  return parts.join(" ");
}

/** Todos los textos de la interfaz en español. El tipo obliga a que cada idioma los tenga todos. */
export const es = {
  /** Formato de fechas y números. */
  locale: "es-ES",
  impacts,
  impactHelp,
  statuses,
  stages,
  kinds,
  reviewStatuses,
  viewports,
  ruleTitle: (ruleId: string): string => ruleNames[ruleId] ?? `Regla técnica ${ruleId}`,

  common: {
    backHome: "Volver al inicio",
    loading: "Cargando…",
    page: "Página: ",
    unexpectedError: "Algo ha salido mal. Vuelve a intentarlo en un momento.",
    /** La API ya responde en español con un motivo concreto. */
    apiError: (_code: string, message: string): string => message,
  },

  app: {
    description: "Pink Bridge: auditoría de accesibilidad web e informes QA.",
    skip: "Saltar al contenido",
    nav: "Principal",
    check: "Nueva revisión",
    history: "Revisiones",
    limits: "Encuentra una parte de los problemas. No certifica que una web cumpla las normas.",
    demo: "Demostración con datos de ejemplo. Es de solo lectura: no se puede analizar ni guardar nada.",
    notFoundTitle: "No encontramos esta página",
    notFoundText: "Puede que la dirección esté mal escrita o que la página ya no exista.",
  },

  access: {
    title: "Token de acceso",
    saved: "Token de acceso guardado",
    label: "Solo si la API lo exige",
    save: "Guardar en esta pestaña",
  },

  home: {
    title: "¿Puede usar tu web todo el mundo?",
    lead: "Te enseñamos qué falla, a quién le afecta y cómo se arregla. Sin palabras técnicas.",
    urlLabel: "Dirección de tu web",
    urlPlaceholder: "https://tuweb.com",
    urlErrors: {
      empty: "Escribe la dirección de la página que quieres revisar.",
      invalid:
        "Esto no parece una dirección web. Empieza por https:// y escribe el resto, por ejemplo https://ejemplo.com",
      protocol:
        "Solo se pueden revisar páginas web. La dirección debe empezar por https:// o http://",
    },
    site: "Revisar también otras páginas",
    siteHint:
      "Sigue los enlaces de tu web y mira cada página en móvil, tablet y ordenador. Tarda más. Nunca envía formularios.",
    maxPages: "Número máximo de páginas (de 1 a 10)",
    submitting: "Revisando…",
    submit: "Revisar",
    noScreenshots: "No guardar capturas",
    screenshotsHint: "Las capturas se guardan solo en este ordenador.",
    example: "Ver un ejemplo",
    opening: "Abriendo…",
    useIt: "Usarlo con mi web",
    heardBefore: "Quien no ve la pantalla oye",
    heard: "«Botón»",
    heardAfter: "y no sabe que sirve para buscar.",
  },

  glossary: {
    title: "¿Qué significan estas palabras?",
    terms: [
      [
        "Revisión",
        "Una comprobación de una página en un momento concreto. En la API se llama «análisis».",
      ],
      [
        "Problema automático",
        "Un fallo que la herramienta puede comprobar sola, como una imagen sin descripción.",
      ],
      [
        "Para revisar a mano",
        "Algo que la herramienta no puede decidir. Una persona debe mirarlo para saber si la página cumple.",
      ],
      [
        "Gravedad",
        "Cuánto impide usar la página. Crítico impide usar esa parte; grave la dificulta mucho; moderado la molesta; menor es un detalle.",
      ],
      [
        "Lector de pantalla",
        "Programa que lee la página en voz alta. Lo usan personas ciegas o con baja visión.",
      ],
      ["WCAG", "Normas internacionales de accesibilidad web. El nivel AA es el objetivo habitual."],
      [
        "Elemento",
        "Una parte concreta de la página donde se ha encontrado el problema, como un botón o una imagen.",
      ],
      [
        "Selector",
        "Ruta técnica que localiza el elemento en el código de la página. Sirve para desarrolladores.",
      ],
      ["Regla técnica", "Nombre interno de la comprobación de axe-core, por ejemplo image-alt."],
      [
        "Tamaños de pantalla",
        "Móvil (390 píxeles), tablet (768) y escritorio (1280). Cada tamaño puede mostrar problemas distintos.",
      ],
    ] as readonly (readonly [string, string])[],
  },

  analysis: {
    openErrorTitle: "No se pudo abrir esta revisión",
    openingTitle: "Abriendo la revisión",
    openingText: "Un momento, estamos cargando la información.",
    failedTitle: "No se pudo terminar la revisión",
    failedUnknown: "La revisión terminó con un error.",
    failedHint:
      "Que la revisión no haya terminado no significa que la página no tenga problemas: no se ha podido comprobar. Puedes intentarlo de nuevo.",
    errorCode: "Código técnico:",
    checkAnother: "Revisar otra página",
    resultsTitle: "Resultados de la revisión",
    summarySentence,
    disclaimer:
      "Pink Bridge ayuda a encontrar problemas. No certifica que la página cumpla WCAG ni sustituye las pruebas con personas que usan tecnologías de apoyo.",
    nextTitle: "Qué hacer ahora",
    nextSteps: [
      "Revisa los problemas, empezando por los críticos. Usa el filtro «Gravedad» en la lista de abajo.",
      "Corrígelos en tu proyecto. Si usas un asistente de programación, descarga sus instrucciones.",
      "Vuelve a revisar la página para comprobar que los problemas han desaparecido.",
    ],
    saveTitle: "Guardar o compartir",
    reportHtml: "Informe para compartir (HTML)",
    reportHtmlHint: "Se abre en cualquier navegador. Envíalo a tu equipo.",
    reportHtmlFile: "informe",
    reportJson: "Datos completos (JSON)",
    reportJsonHint: "Para programas que quieran procesar los resultados.",
    reportJsonFile: "datos",
    prompts: "Instrucciones para un asistente de programación (Markdown)",
    promptsHint: "Sirven para pedir a Claude Code o Codex que corrijan los problemas.",
    promptsFile: "instrucciones",
    downloadFailed: "No se pudo descargar. Comprueba el token de acceso.",
    metaUrl: "Página revisada",
    metaStatus: "Estado",
    metaDate: "Fecha",
    metaDuration: "Tiempo que tardó",
    metaEngine: "Motor de comprobación",
    progressTitle: "Estamos revisando la página",
    progressLead: "Esto tarda unos segundos. No hace falta que hagas nada más mientras esperas.",
    queued: "En cola, esperando su turno",
    stageDone: "hecho",
    stageCurrent: "en curso",
    stagePending: "pendiente",
  },

  prompt: {
    copy: "Copiar instrucciones para el asistente",
    copied: "Instrucciones copiadas. Pégalas en Claude Code o Codex.",
    noClipboard: "Este navegador no permite copiar al portapapeles.",
    copyFailed: "No se pudo copiar automáticamente.",
    copyByHand: "Selecciona el texto de abajo y cópialo con Ctrl+C o Cmd+C.",
    textLabel: "Instrucciones para el asistente",
    downloadHint: "Descarga el archivo con el enlace de arriba.",
    fileSuffix: "agente",
    file: "ARCHIVO",
    terminalTitle: "Cómo usarlas desde la terminal",
    terminalBefore: "Primero descarga el archivo",
    terminalMiddle:
      "Después, en la terminal y dentro de la carpeta del proyecto que quieres corregir, cambia",
    terminalAfter: "por la ruta de ese archivo y ejecuta uno de estos comandos.",
    warning:
      "Las instrucciones incluyen texto de la web revisada. Revisa cada cambio que proponga el asistente antes de aceptarlo.",
  },

  summary: {
    title: "Resumen en cifras",
    automatic: "Problemas automáticos",
    affected: "Partes de la página afectadas",
    review: "Para revisar a mano",
    passed: "Comprobaciones que sí superó",
    hint: "Un mismo problema puede afectar a varias partes de la página.",
    bySeverity: "Por gravedad",
    none: "No se ha encontrado ningún problema automático.",
  },

  findings: {
    title: "Problemas encontrados",
    loading: "Cargando la lista de problemas…",
    none: "No hemos encontrado ningún problema automático ni comprobación pendiente de revisar.",
    intro:
      "Cada tarjeta es un problema. Pulsa «Ver cómo arreglarlo» para ver dónde está y qué hacer.",
    filters: "Mostrar solo",
    kind: "Tipo de problema",
    allKinds: "Todos",
    impact: "Gravedad",
    allImpacts: "Todas",
    rule: "Regla técnica (para desarrolladores)",
    allRules: "Todas",
    showing: (visible: number, total: number): string =>
      `Mostrando ${count(visible, "problema", "problemas")} de ${count(total, "problema", "problemas")}.`,
    noMatch: "No hay problemas que coincidan con estos filtros.",
    clear: "Quitar filtros",
    where: "Dónde:",
    affected: (value: number): string => count(value, "elemento afectado", "elementos afectados"),
    show: "Ver cómo arreglarlo",
    hide: "Ocultar",
    detailTitle: "Cómo arreglar:",
    yourReview: "Tu revisión:",
    needsReviewHelp:
      "La herramienta no puede decidirlo sola. Una persona debe comprobar si la página cumple.",
    meaning: "Qué significa",
    wcagTitle: "Norma WCAG relacionada",
    wcag: (references: string): string =>
      `WCAG ${references}. Son las normas internacionales de accesibilidad web.`,
    noWcag: "No está ligado a una norma WCAG concreta: es una buena práctica.",
    fix: "Cómo arreglarlo",
    helpLink: "Leer la explicación de esta regla (se abre en otra pestaña)",
    location: "Dónde está",
    locationHint:
      "Cada elemento es una parte concreta de la página. El selector sirve para localizarlo en el código.",
    truncated: (shown: number, total: number): string =>
      `Se muestran los primeros ${String(shown)} de ${String(total)} elementos.`,
    element: (position: number): string => `Elemento ${String(position)}. Selector:`,
    redacted: "Algunos valores sensibles se han ocultado.",
    footer:
      "Esta lista muestra lo que encontró la revisión. Tu seguimiento se guarda aparte y no cambia el resultado.",
  },

  /** Pantalla de resultados: conclusión, captura con números y lista de problemas. */
  results: {
    headline: {
      blocks: (n: number): string =>
        `Hay ${count(n, "cosa que impide", "cosas que impiden")} usar esta web`,
      hard: (n: number): string =>
        `Hay ${count(n, "cosa que hace", "cosas que hacen")} difícil usar esta web`,
      annoying: (n: number): string => `Hay ${count(n, "detalle", "detalles")} que mejorar`,
      unknown: (n: number): string => `Hay ${count(n, "detalle", "detalles")} que mejorar`,
      none: (): string => "No hemos encontrado problemas automáticos",
    },
    rest: (n: number): string =>
      n === 1
        ? "Otra cosa la hace más incómoda."
        : `Otras ${String(n)} cosas la hacen más incómoda.`,
    toReview: (n: number): string =>
      n === 1
        ? "Un punto lo tiene que mirar una persona."
        : `${String(n)} puntos los tiene que mirar una persona.`,
    level: {
      blocks: "Impide usarla",
      hard: "La hace difícil",
      annoying: "Molesta un poco",
      unknown: "Gravedad sin valorar",
    },
    listTitle: "Problemas, del más grave al menos grave",
    reviewTitle: "Para que lo mire una persona",
    showing: (visible: number, total: number): string =>
      `Mostrando ${String(visible)} de ${count(total, "problema", "problemas")}.`,
    captureTitle: "Captura de la página",
    captureHint: "Pulsa un número para ver qué pasa ahí.",
    captureAlt: (size: string, page: string): string => `Captura de ${page} en ${size}`,
    captureScroll: "Captura de la página, con desplazamiento",
    captureLoading: "Cargando la captura…",
    captureFailed: "No se ha podido cargar la captura.",
    captureNone: "Esta revisión no tiene capturas.",
    chooseCapture: "Página y tamaño",
    size: { mobile: "Móvil", tablet: "Tablet", desktop: "Escritorio" },
    pin: (n: number, title: string): string => `${String(n)}: ${title}`,
    detailImage: (title: string): string => `Detalle de la captura: ${title}`,
    wholePage: "Afecta a toda la página.",
    notVisible: "No se puede señalar en la captura: está oculto o fuera de ella.",
    now: { heard: "Ahora se oye", seen: "Ahora se ve", outline: "Ahora el índice" },
    fixed: "Arreglado, por ejemplo",
    howToFix: "Cómo se arregla.",
    where: "Dónde pasa.",
    onlyIn: { mobile: "Solo en móvil", tablet: "Solo en tablet", desktop: "Solo en escritorio" },
    everySize: "En todos los tamaños revisados",
    technical: "Detalles para quien programa",
    followUp: "Apuntar mi seguimiento",
    followUpHint: "Se guarda para todos los sitios donde aparece este problema.",
    share: "Compartir informe",
    includeCaptures: "Incluir las capturas",
    capturesWarning:
      "Las capturas pueden enseñar datos de la página, como nombres o precios. Míralas antes de compartir el informe.",
    downloadReport: "Descargar informe",
    more: "Más opciones",
    deleteCaptures: "Borrar las capturas",
    deleteHint:
      "Se borran las imágenes de esta revisión y no se pueden recuperar. Los problemas y tu seguimiento se quedan.",
    deleteConfirm: "Sí, borrar las capturas",
    deleteCancel: "No, dejarlas",
    deleting: "Borrando…",
    deleted: "Las capturas están borradas.",
    dataTitle: "Datos de la revisión",
  },

  review: {
    /** Estados que el usuario elige, con texto pensado para quien no conoce la herramienta. */
    options: {
      pending: "Todavía no lo he mirado",
      reviewed: "Lo he revisado",
      accepted: "Lo acepto tal cual, no lo voy a corregir",
      fixed: "Ya lo he corregido",
    },
    title: "Tu seguimiento",
    hint: "Sirve para que tu equipo sepa en qué punto está este problema. No cambia el resultado de la revisión.",
    status: "¿En qué punto estás?",
    note: "Nota (opcional)",
    fixedNotice:
      "Pink Bridge no comprueba por sí sola que el problema esté corregido. Para confirmarlo, vuelve a revisar la página cuando hayas hecho el cambio.",
    saving: "Guardando…",
    save: "Guardar mi seguimiento",
    saved: "Tu seguimiento está guardado.",
    lastSaved: "Última vez guardado:",
  },

  history: {
    title: "Revisiones",
    lead: "Aquí queda guardada cada revisión que haces. Puedes abrir una, repetirla o comparar dos.",
    hint: "Repetir una revisión crea una nueva. La anterior no se modifica, así puedes ver cómo cambia la página con el tiempo.",
    loading: "Cargando tus revisiones…",
    empty: "Todavía no has revisado ninguna página.",
    first: "Revisar mi primera página",
    automatic: (value: number): string =>
      count(value, "problema automático", "problemas automáticos"),
    repeat: "Repetir revisión",
    repeatOf: (url: string): string => `Repetir revisión de ${url}`,
    comparePrevious: "Comparar con la anterior",
    comparePreviousOf: (url: string, date: string): string =>
      `Comparar con la anterior: ${url}, ${date}`,
    pages: "Páginas del historial",
    previous: "Anterior",
    next: "Siguiente",
    position: (page: number, total: number): string => `Página ${String(page)} de ${String(total)}`,
  },

  compareForm: {
    title: "¿Quieres ver qué ha cambiado?",
    hint: "Elige dos revisiones completadas de la misma página. Te diremos qué problemas son nuevos, cuáles han desaparecido y cuáles siguen igual.",
    first: "Primera revisión (la más antigua)",
    second: "Segunda revisión (la más reciente)",
    choose: "Elegir…",
    submit: "Comparar",
  },

  comparison: {
    matches: {
      exact: "Mismo problema, misma parte de la página",
      approximate: "Parece el mismo problema, pero en otra posición",
    },
    affected: (value: number): string =>
      `${count(value, "parte", "partes")} de la página afectadas`,
    errorTitle: "No se pudo comparar",
    backToHistory: "Volver a mis revisiones",
    loadingTitle: "Comparando las revisiones",
    loading: "Calculando las diferencias…",
    title: "Qué ha cambiado",
    notice:
      "«Resuelto» significa que el problema ya no aparece en la revisión más reciente. No significa que esté comprobado como corregido: confírmalo revisando la página.",
    summary: "Resumen de cambios",
    newTitle: "Problemas nuevos",
    newHint: "Están en la revisión más reciente y no estaban en la anterior.",
    newEmpty: "No hay problemas nuevos.",
    resolvedTitle: "Resueltos (sin comprobar)",
    resolvedHint: "Estaban en la revisión anterior y ya no aparecen.",
    resolvedEmpty: "No hay problemas que hayan dejado de aparecer.",
    persistentTitle: "Siguen igual",
    persistentHint: "Aparecen en las dos revisiones: todavía no se han corregido.",
    persistentEmpty: "Ningún problema sigue igual.",
    automaticDelta: "Cambio en problemas automáticos",
    affectedDelta: "Cambio en partes afectadas",
    limits: "Límites de esta comparación",
    /** La API ya envía los límites en español. */
    limitations: (fromApi: readonly string[]): readonly string[] => fromApi,
  },
};

export type Texts = typeof es;
