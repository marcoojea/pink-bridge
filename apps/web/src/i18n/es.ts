import {
  count,
  PROBLEM_TEXTS,
  ruleName,
  type AnalysisStage,
  type AnalysisStatus,
  type AnalysisSummary,
  type FindingKind,
  type Impact,
  type ReviewStatus,
  type ViewportName,
} from "@pink-bridge/shared";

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
  ruleTitle: (ruleId: string): string => ruleName(ruleId, "es"),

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
    urlPlaceholder: "tuweb.com",
    urlErrors: {
      empty: "Escribe la dirección de la página que quieres revisar.",
      invalid:
        "Esto no parece una dirección web. Escríbela como en el navegador, por ejemplo tuweb.com",
      protocol:
        "Solo se pueden revisar páginas web. La dirección debe empezar por https:// o http://",
    },
    site: "Revisar también otras páginas",
    siteHint:
      "Sigue los enlaces de tu web y mira cada página en móvil, tablet y ordenador. Tarda más. Nunca envía formularios.",
    maxPages: (max: number): string => `Número máximo de páginas (de 1 a ${String(max)})`,
    submitting: "Revisando…",
    submit: "Revisar",
    noScreenshots: "No guardar capturas",
    screenshotsHint: "Las capturas se guardan solo en este ordenador.",
    publicHint:
      "Gratis y sin registro. Solo puede ver la revisión quien tenga su enlace, y se borra sola en menos de un día.",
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
      "Revisa los problemas de arriba abajo: la lista empieza por los más graves.",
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
    progressLead:
      "Lo normal es menos de medio minuto. Si la web es grande o revisas varias páginas, puede tardar un par de minutos o más. No hace falta que hagas nada mientras esperas.",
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
    affected: PROBLEM_TEXTS.es.affected,
    show: "Ver cómo arreglarlo",
    hide: "Ocultar",
    detailTitle: "Cómo arreglar:",
    yourReview: "Tu revisión:",
    needsReviewHelp: PROBLEM_TEXTS.es.needsReviewHelp,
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
    ...PROBLEM_TEXTS.es,
    showing: (visible: number, total: number): string =>
      `Mostrando ${String(visible)} de ${count(total, "problema", "problemas")}.`,
    captureHint: "Pulsa un número para ver qué pasa ahí.",
    showKeyboard: "Ver el recorrido con el teclado",
    captureScroll: "Captura de la página, con desplazamiento",
    captureLoading: "Cargando la captura…",
    captureFailed: "No se ha podido cargar la captura.",
    captureNone: "Esta revisión no tiene capturas.",
    chooseCapture: "Página y tamaño",
    pin: (n: number, title: string): string => `${String(n)}: ${title}`,
    followUp: "Apuntar mi seguimiento",
    followUpHint: "Se guarda para todos los sitios donde aparece este problema.",
    publicHint: "Esta revisión se borrará sola. Descarga el informe si lo quieres conservar.",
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

  criteria: {
    title: "Revisión completa con WCAG 2.2",
    lead: "La revisión automática solo ve una parte. Aquí tienes los 55 criterios de nivel A y AA, con lo que hay que mirar en cada uno. Que no se haya encontrado ningún problema no significa que se cumpla: eso lo decides tú. El resultado sale en el informe.",
    statuses: {
      pass: "Cumple",
      fail: "Falla",
      not_applicable: "No aplica",
      not_checked: "Sin comprobar",
    },
    principles: {
      "1": "1. Se puede percibir",
      "2": "2. Se puede usar",
      "3": "3. Se entiende",
      "4": "4. Funciona con otras herramientas",
    },
    screenReader: "Pruebas con lector de pantalla",
    screenReaderLead:
      "Esto no lo puede hacer un programa: escucha la página con VoiceOver o NVDA y apunta qué pasa.",
    screenReaderSummary: "Pruebas guiadas",
    left: (left: number, total: number): string =>
      left === 0 ? "Todo comprobado" : `${String(left)} de ${String(total)} sin comprobar`,
    level: (level: string): string => `Nivel ${level}`,
    automatic: "revisión automática",
    start: "Comprobar el siguiente",
    next: "Pasar al siguiente sin comprobar",
    complete: "Has comprobado los 55 criterios.",
    failures: "La revisión automática ha encontrado:",
    doubts: "La revisión automática no está segura de:",
    result: "Resultado",
    note: "Nota (opcional)",
    noteRequired: "Explicación (obligatoria)",
    noteHint: "Qué has probado y dónde. Se incluye en el informe.",
    explainFailure: "Cuenta qué falla y en qué parte de la página. Se incluye en el informe.",
    explainDiscard:
      "Hay problemas encontrados en este criterio. Cuenta por qué no los tienes en cuenta. Se incluye en el informe.",
    missingNote: "Falta la explicación. Sin ella no se puede justificar el resultado.",
    save: "Guardar resultado",
    saved: "Resultado guardado.",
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
    publicLead:
      "Las revisiones que has hecho desde este navegador. Se borran solas en menos de un día, a veces antes: descarga el informe si lo quieres conservar.",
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
