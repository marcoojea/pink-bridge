import { useTexts } from "../i18n/index.js";

/**
 * Dibujo decorativo de la portada: una web inventada con un botón sin nombre. Va oculto a los
 * lectores de pantalla; lo que enseña lo cuenta el texto que lo acompaña.
 */
export function HomeIllustration() {
  const t = useTexts();
  return (
    <div className="home-stage">
      <div className="home-frame">
        <div className="mock-page" aria-hidden="true">
          <div className="mock-scene" lang="es">
            <span className="mock-logo">Horno Aurora</span>
            <span className="mock-nav">
              <span>Pan</span>
              <span>Dulces</span>
              <span>Encargos</span>
            </span>
            <span className="mock-search">
              <svg viewBox="0 0 20 20" focusable="false">
                <circle cx="8.5" cy="8.5" r="6" />
                <path d="M13 13l5 5" />
              </svg>
            </span>
            <span className="mock-mark" />
            <span className="mock-title">Pan de masa madre, cada mañana</span>
            <span className="mock-hours">Abierto de 7:00 a 14:30</span>
            <span className="mock-arrow">
              <svg viewBox="0 0 20 20" focusable="false">
                <path d="M3 10h14M11 4l6 6-6 6" />
              </svg>
            </span>
            <span className="mock-orders">Encargos para el fin de semana</span>
            <svg
              className="mock-bread"
              viewBox="0 0 200 210"
              preserveAspectRatio="xMidYMid slice"
              focusable="false"
            >
              <rect width="200" height="210" fill="#ffc83d" />
              <circle cx="46" cy="44" r="58" fill="#ffd96f" />
              <path d="M0 150h200v60H0z" fill="#2b59c3" />
              <path d="M0 150h200v9H0z" fill="#5b82dc" />
              <path d="M22 172c0 7 36 11 92 11s84-4 84-11z" fill="#1c3f93" />
              <path
                d="M20 146c0-44 38-72 88-72s88 28 88 72c0 18-22 26-88 26s-88-8-88-26z"
                fill="#c8742a"
              />
              <path
                d="M20 146c0-44 38-72 88-72 20 0 38 4 52 12-70-2-112 24-118 78-15-4-22-10-22-18z"
                fill="#e39a47"
              />
              <path
                d="M196 146c0 18-22 26-88 26-20 0-36-1-49-3 60 0 112-12 120-62 11 10 17 24 17 39z"
                fill="#9c5218"
              />
              <g fill="none" stroke="#ffe6b8" strokeWidth="7" strokeLinecap="round">
                <path d="M70 96c-3 12-3 24 0 36" />
                <path d="M102 88c-3 14-3 30 0 46" />
                <path d="M134 92c-3 12-3 28 0 40" />
              </g>
            </svg>
          </div>
        </div>
      </div>
      <p className="home-heard">
        <span>{t.home.heardBefore}</span> <strong>{t.home.heard}</strong>{" "}
        <span>{t.home.heardAfter}</span>
      </p>
    </div>
  );
}
