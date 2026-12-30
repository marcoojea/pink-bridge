import { useTexts } from "../i18n/index.js";

/** Explicación plegable de las palabras que usa la herramienta. Se abre con un clic o con Intro. */
export function Glossary() {
  const t = useTexts();
  return (
    <details className="glossary">
      <summary>{t.glossary.title}</summary>
      <dl>
        {t.glossary.terms.map(([term, meaning]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
