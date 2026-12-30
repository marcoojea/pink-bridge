import { lazy, Suspense } from "react";
import { HomeView } from "./views/HomeView.js";
import { routeHref, useRoute } from "./router.js";
import { useViewHeading } from "./viewHeading.js";

// Las vistas poco frecuentes se cargan al abrirlas: la portada llega antes.
import { DEMO } from "./demo.js";
import { useTexts } from "./i18n/index.js";
import { LanguageSwitch } from "./components/LanguageSwitch.js";
import { AccessForm } from "./components/AccessForm.js";
const AnalysisView = lazy(() =>
  import("./views/AnalysisView.js").then((module) => ({ default: module.AnalysisView })),
);
const ComparisonView = lazy(() =>
  import("./views/ComparisonView.js").then((module) => ({ default: module.ComparisonView })),
);
const HistoryView = lazy(() =>
  import("./views/HistoryView.js").then((module) => ({ default: module.HistoryView })),
);

export function App() {
  const route = useRoute();
  const t = useTexts();

  return (
    <>
      <a
        className="skip-link"
        href="#contenido"
        onClick={(event) => {
          // Las rutas van en el hash: seguir el enlace cambiaría de vista en vez de saltar.
          event.preventDefault();
          document.getElementById("contenido")?.focus();
        }}
      >
        {t.app.skip}
      </a>
      <header className="site-header">
        <p className="brand">
          <svg className="brand-mark" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="4.5" cy="17" r="3" fill="currentColor" />
            <circle cx="19.5" cy="17" r="3" fill="currentColor" />
            <path
              d="M7 17C8.5 7 15.5 7 17 17"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          Pink Bridge
        </p>
        <nav aria-label={t.app.nav}>
          <ul className="nav-list">
            <li>
              <a href={routeHref("home")} aria-current={route.name === "home" ? "page" : undefined}>
                {t.app.check}
              </a>
            </li>
            <li>
              <a
                href={routeHref("history")}
                aria-current={route.name === "history" ? "page" : undefined}
              >
                {t.app.history}
              </a>
            </li>
          </ul>
        </nav>
        <LanguageSwitch />
        {!DEMO && <AccessForm />}
      </header>
      <main id="contenido" tabIndex={-1}>
        {DEMO && (
          <p role="note" className="demo-banner">
            {t.app.demo}
          </p>
        )}
        <div key={route.name === "analysis" ? route.id : route.name} className="view-enter">
          <Suspense fallback={<p role="status">{t.common.loading}</p>}>
            {route.name === "home" && <HomeView />}
            {route.name === "history" && <HistoryView />}
            {route.name === "analysis" && <AnalysisView key={route.id} id={route.id} />}
            {route.name === "compare" && (
              <ComparisonView key={`${route.from}-${route.to}`} from={route.from} to={route.to} />
            )}
            {route.name === "notFound" && <NotFoundView />}
          </Suspense>
        </div>
      </main>
    </>
  );
}

function NotFoundView() {
  const t = useTexts();
  const headingRef = useViewHeading(t.app.notFoundTitle);
  return (
    <section className="card">
      <h1 tabIndex={-1} ref={headingRef}>
        {t.app.notFoundTitle}
      </h1>
      <p>{t.app.notFoundText}</p>
      <p>
        <a href={routeHref("home")}>{t.common.backHome}</a>
      </p>
    </section>
  );
}
