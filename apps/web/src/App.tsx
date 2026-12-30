import { lazy, Suspense } from "react";
import { HomeView } from "./views/HomeView.js";
import { routeHref, useRoute } from "./router.js";
import { useViewHeading } from "./viewHeading.js";

// Las vistas poco frecuentes se cargan al abrirlas: la portada llega antes.
import { DEMO } from "./demo.js";
import { PUBLIC } from "./public.js";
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
        <a
          className="brand"
          href={routeHref("home")}
          aria-current={route.name === "home" ? "page" : undefined}
        >
          <svg className="brand-mark" viewBox="0 0 26 18" aria-hidden="true" focusable="false">
            <path
              d="M3 14c0-6 4-10 10-10s10 4 10 10"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="3" cy="14" r="3" fill="currentColor" />
            <circle cx="23" cy="14" r="3" fill="currentColor" />
          </svg>
          Pink Bridge
        </a>
        <nav aria-label={t.app.nav}>
          <ul className="nav-list">
            {route.name !== "home" && !DEMO && (
              <li>
                <a href={routeHref("home")}>{t.app.check}</a>
              </li>
            )}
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
      </header>
      <main id="contenido" tabIndex={-1} className={route.name === "home" ? "home" : undefined}>
        {DEMO && route.name !== "home" && (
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
      <footer className="site-footer">
        <p>{t.app.limits}</p>
        {!DEMO && !PUBLIC && <AccessForm />}
      </footer>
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
