import { PUBLIC } from "../../public.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  filterFindings,
  firstPlace,
  groupFindings,
  headlineOf,
  NO_FILTERS,
  type Analysis,
  type CriterionReview,
  type Finding,
  type FindingFilters,
  type ProblemGroup,
  type ReviewState,
  type Screenshot,
} from "@pink-bridge/shared";
import { getCriteria, getFindings, getReviews, getScreenshots } from "../../api/client.js";
import { messageOf } from "../../errors.js";
import { useTexts } from "../../i18n/index.js";
import { formatDate } from "../../labels.js";
import { hashParams, setHashParams } from "../../router.js";
import { CapturePane } from "./CapturePane.js";
import { CriteriaReview } from "./CriteriaReview.js";
import { MoreOptions } from "./MoreOptions.js";
import { filtersFromParams, ProblemFilters } from "./ProblemFilters.js";
import { problemButtonId, ProblemItem } from "./ProblemItem.js";
import { SharePanel } from "./SharePanel.js";

interface Loaded {
  readonly findings: readonly Finding[];
  readonly reviews: Readonly<Record<string, ReviewState>>;
  readonly criteria: readonly CriterionReview[];
  readonly captures: readonly Screenshot[];
  readonly capturesFailed: boolean;
}

async function load(id: string, signal: AbortSignal): Promise<Loaded> {
  const [findings, reviews, criteria, captures] = await Promise.all([
    getFindings(id, {}, signal),
    getReviews(id, signal),
    getCriteria(id, signal),
    // Sin capturas el resultado sigue siendo útil: el fallo se avisa en su sitio.
    getScreenshots(id, signal).catch(() => null),
  ]);
  return {
    findings,
    reviews: Object.fromEntries(reviews.map((review) => [review.findingId, review])),
    criteria,
    captures: captures ?? [],
    capturesFailed: captures === null,
  };
}

/** Resultado de una revisión terminada: conclusión, captura con números y lista de problemas. */
export function ResultsView({ analysis }: { readonly analysis: Analysis }) {
  const t = useTexts();
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<unknown>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    load(analysis.id, controller.signal).then(
      (loaded) => {
        if (!controller.signal.aborted) {
          setData(loaded);
        }
      },
      (reason: unknown) => {
        if (!controller.signal.aborted) {
          setError(reason);
        }
      },
    );
    return () => {
      controller.abort();
    };
  }, [analysis.id]);

  const settled = data !== null || error !== null;
  useEffect(() => {
    if (settled) {
      headingRef.current?.focus();
    }
  }, [settled]);

  const groups = useMemo(() => groupFindings(data?.findings ?? []), [data?.findings]);
  const headline = headlineOf(groups);

  return (
    <section aria-labelledby="titulo-resultados" className="results">
      <div className="results-head">
        <div>
          <p className="results-page">
            {analysis.url} · {formatDate(analysis.createdAt, t.locale)}
          </p>
          <h1 id="titulo-resultados" tabIndex={-1} ref={headingRef}>
            {data === null
              ? t.analysis.resultsTitle
              : t.results.headline[headline.level](headline.main)}
          </h1>
          {headline.rest > 0 && <p className="results-more">{t.results.rest(headline.rest)}</p>}
          {headline.review > 0 && (
            <p className="results-more">{t.results.toReview(headline.review)}</p>
          )}
          {PUBLIC && data !== null && <p className="hint">{t.results.publicHint}</p>}
        </div>
        {data !== null && (
          <SharePanel analysisId={analysis.id} hasCaptures={data.captures.length > 0} />
        )}
      </div>
      {error !== null && (
        <p role="alert" className="notice notice-error">
          {messageOf(error, t)}
        </p>
      )}
      {!settled && (
        <>
          <p role="status">{t.findings.loading}</p>
          <ul className="finding-list" aria-hidden="true">
            {[0, 1, 2].map((row) => (
              <li key={row} className="skeleton-row" />
            ))}
          </ul>
        </>
      )}
      {data !== null && (
        <Results analysis={analysis} data={data} groups={groups} onChange={setData} />
      )}
    </section>
  );
}

function Results({
  analysis,
  data,
  groups,
  onChange,
}: {
  readonly analysis: Analysis;
  readonly data: Loaded;
  readonly groups: readonly ProblemGroup[];
  readonly onChange: (data: Loaded) => void;
}) {
  const t = useTexts();
  const { captures } = data;
  const [filters, setFilters] = useState<FindingFilters>(() => filtersFromParams(hashParams()));
  // `undefined`: nadie ha elegido todavía y se abre el primero de la lista.
  const [chosenKey, setChosenKey] = useState<string | null | undefined>(undefined);
  const [captureIndex, setCaptureIndex] = useState<number | null>(null);
  // Quien abrió el detalle: un punto de la captura o el propio botón de la lista.
  const [openerId, setOpenerId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.kind) params.set("tipo", filters.kind);
    if (filters.impact) params.set("gravedad", filters.impact);
    if (filters.ruleId) params.set("regla", filters.ruleId);
    setHashParams(params);
  }, [filters]);

  const visible = filterFindings(groups, filters);
  const selected =
    chosenKey === undefined ? visible[0] : visible.find((group) => group.key === chosenKey);
  const capture =
    captures.find((item) => item.index === captureIndex) ??
    captures.find((item) => item.viewport === "desktop") ??
    captures[0];
  const sizes = [
    ...new Set(
      captures.length > 0
        ? captures.map((item) => item.viewport)
        : data.findings.map((finding) => finding.viewport ?? "desktop"),
    ),
  ];
  const filtered = filters.kind !== "" || filters.impact !== "" || filters.ruleId !== "";

  useEffect(() => {
    if (selected === undefined) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      const { target } = event;
      if (
        event.key !== "Escape" ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }
      const opener = openerId === null ? null : document.getElementById(openerId);
      setChosenKey(null);
      (opener ?? document.getElementById(problemButtonId(selected)))?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [selected, openerId]);

  function changeFilters(next: FindingFilters): void {
    setFilters(next);
    setChosenKey(undefined);
    setOpenerId(null);
  }

  function openFrom(opener: string, group: ProblemGroup): void {
    setOpenerId(opener);
    // El detalle tiene que estar pintado antes de mover el foco, o la página se desplaza mal.
    flushSync(() => {
      setChosenKey(group.key);
    });
    document.getElementById(problemButtonId(group))?.focus();
  }

  function toggleFromList(group: ProblemGroup): void {
    if (group === selected) {
      setChosenKey(null);
      return;
    }
    setOpenerId(problemButtonId(group));
    const place = firstPlace(group, captures, capture);
    flushSync(() => {
      setChosenKey(group.key);
      if (place) {
        setCaptureIndex(place.capture.index);
      }
    });
    // Al cerrarse el anterior, el que se acaba de abrir puede quedar fuera de la vista.
    document.getElementById(problemButtonId(group))?.scrollIntoView({ block: "nearest" });
  }

  function listOf(kind: Finding["kind"]) {
    return visible
      .filter((group) => group.kind === kind)
      .map((group) => (
        <ProblemItem
          key={group.key}
          analysisId={analysis.id}
          group={group}
          captures={captures}
          capture={capture}
          sizes={sizes}
          open={group === selected}
          onToggle={() => {
            toggleFromList(group);
          }}
          reviews={data.reviews}
          onSaved={(review) => {
            onChange({ ...data, reviews: { ...data.reviews, [review.findingId]: review } });
          }}
        />
      ));
  }

  const automatic = listOf("automatic");
  const toReview = listOf("needs_review");

  return (
    <>
      <div className="results-columns">
        {capture === undefined ? (
          <p className="hint results-no-capture">
            {data.capturesFailed ? t.results.captureFailed : t.results.captureNone}
          </p>
        ) : (
          <CapturePane
            analysisId={analysis.id}
            captures={captures}
            capture={capture}
            groups={visible}
            selectedKey={selected?.key ?? null}
            onCapture={(next) => {
              setCaptureIndex(next.index);
            }}
            onSelect={(key) => {
              const group = visible.find((item) => item.key === key);
              if (group) {
                openFrom(`punto-${String(group.number)}`, group);
              }
            }}
          />
        )}
        <div className="results-list">
          {filtered && (
            <div className="results-filtered">
              <p role="status">{t.results.showing(visible.length, groups.length)}</p>
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  changeFilters(NO_FILTERS);
                }}
              >
                {t.findings.clear}
              </button>
            </div>
          )}
          {groups.length === 0 && <p>{t.findings.none}</p>}
          {groups.length > 0 && visible.length === 0 && <p>{t.findings.noMatch}</p>}
          {automatic.length > 0 && (
            <section aria-labelledby="titulo-problemas">
              <h2 id="titulo-problemas">{t.results.listTitle}</h2>
              <ol className="problems">{automatic}</ol>
            </section>
          )}
          {toReview.length > 0 && (
            <section aria-labelledby="titulo-dudas">
              <h2 id="titulo-dudas">{t.results.reviewTitle}</h2>
              <ol className="problems">{toReview}</ol>
            </section>
          )}
        </div>
      </div>
      <CriteriaReview
        analysisId={analysis.id}
        findings={data.findings}
        groups={groups}
        initialReviews={data.criteria}
        onOpenProblem={(group, opener) => {
          // Un filtro puesto podría esconder justo el problema que se quiere ver.
          changeFilters(NO_FILTERS);
          openFrom(opener, group);
        }}
      />
      <p className="hint">{t.analysis.disclaimer}</p>
      <MoreOptions
        analysis={analysis}
        hasCaptures={captures.length > 0}
        onCapturesDeleted={() => {
          onChange({ ...data, captures: [] });
        }}
      >
        <ProblemFilters
          filters={filters}
          rules={[...new Set(groups.map((group) => group.ruleId))]}
          onChange={changeFilters}
        />
      </MoreOptions>
    </>
  );
}
