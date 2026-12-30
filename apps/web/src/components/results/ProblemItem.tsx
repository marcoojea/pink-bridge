import {
  findingText,
  type Box,
  type ReviewState,
  type Screenshot,
  type ViewportName,
} from "@pink-bridge/shared";
import { DEMO } from "../../demo.js";
import { useLanguage, useTexts, type Texts } from "../../i18n/index.js";
import { ReviewEditor } from "../ReviewEditor.js";
import { cropAround } from "./crop.js";
import { firstPlace, levelOf, type ProblemGroup } from "./groups.js";
import { plainText } from "./plain.js";
import { TechnicalDetails } from "./TechnicalDetails.js";
import { useCaptureSrc } from "./useCaptureSrc.js";
import { useProblemTitle } from "./useProblemTitle.js";

/** Identificador del botón de un problema, para poder llevar el foco hasta él. */
export const problemButtonId = (group: ProblemGroup): string => `problema-${String(group.number)}`;

export function ProblemItem({
  analysisId,
  group,
  captures,
  capture,
  sizes,
  open,
  onToggle,
  reviews,
  onSaved,
}: {
  readonly analysisId: string;
  readonly group: ProblemGroup;
  readonly captures: readonly Screenshot[];
  readonly capture: Screenshot | undefined;
  /** Tamaños de pantalla que se han revisado. */
  readonly sizes: readonly ViewportName[];
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly reviews: Readonly<Record<string, ReviewState>>;
  readonly onSaved: (review: ReviewState) => void;
}) {
  const t = useTexts();
  const language = useLanguage();
  const title = useProblemTitle()(group);
  const buttonId = problemButtonId(group);
  const plain = plainText(group.ruleId, language);
  const technical = findingText(group.findings[0], language);
  const place = firstPlace(group, captures, capture);
  const review = group.findings.map(({ id }) => reviews[id]).find((item) => item !== undefined);

  return (
    <li className="problem">
      <h3>
        <button
          type="button"
          id={buttonId}
          className="problem-button"
          aria-expanded={open}
          aria-controls={`${buttonId}-detalle`}
          onClick={onToggle}
        >
          <span className="problem-number">{group.number}</span>
          <span className="problem-name">
            <span className="problem-title">{title}</span>
            <span className={`problem-level problem-level-${levelOf(group.impact)}`}>
              {t.results.level[levelOf(group.impact)]}
            </span>
          </span>
          <span className="problem-arrow" aria-hidden="true" />
        </button>
      </h3>
      <div id={`${buttonId}-detalle`} className="problem-detail" hidden={!open}>
        {open && (
          <>
            {place ? (
              <Crop analysisId={analysisId} title={title} {...place} />
            ) : (
              captures.length > 0 && (
                <p className="hint">
                  {isWholePage(group) ? t.results.wholePage : t.results.notVisible}
                </p>
              )
            )}
            {group.kind === "needs_review" && (
              <p className="notice">{t.findings.needsReviewHelp}</p>
            )}
            <p>{plain?.what ?? technical.description}</p>
            {plain?.example && (
              <dl className="now-fixed">
                <div>
                  <dt>{t.results.now[plain.example.sense]}</dt>
                  <dd>{plain.example.now}</dd>
                </div>
                <div className="now-fixed-after">
                  <dt>{t.results.fixed}</dt>
                  <dd>{plain.example.fixed}</dd>
                </div>
              </dl>
            )}
            <p>
              <strong>{t.results.howToFix}</strong> {plain?.fix ?? technical.recommendation}
            </p>
            <p className="problem-where">
              <strong>{t.results.where}</strong> {whereText(group, sizes, t)}
            </p>
            <TechnicalDetails group={group} review={review} />
            {!DEMO && (
              <details>
                <summary>{t.results.followUp}</summary>
                <div className="stack">
                  {group.findings.length > 1 && <p className="hint">{t.results.followUpHint}</p>}
                  <ReviewEditor findings={group.findings} review={review} onSaved={onSaved} />
                </div>
              </details>
            )}
          </>
        )}
      </div>
    </li>
  );
}

function isWholePage(group: ProblemGroup): boolean {
  return group.findings.some(({ nodes }) =>
    nodes.some(({ selector }) => selector === "html" || selector === "body"),
  );
}

/** Páginas y, si se revisó más de un tamaño, en cuáles aparece. */
function whereText(group: ProblemGroup, sizes: readonly ViewportName[], t: Texts): string {
  const pages = [...new Set(group.findings.flatMap(({ pageUrl }) => pageUrl ?? []))];
  const found = sizes.filter((size) =>
    group.findings.some(({ viewport }) => (viewport ?? "desktop") === size),
  );
  const [only] = found;
  const sizeText =
    sizes.length < 2 || only === undefined
      ? ""
      : found.length === sizes.length
        ? t.results.everySize
        : found.length === 1
          ? t.results.onlyIn[only]
          : found.map((size) => t.results.size[size]).join(", ");
  const elements = t.findings.affected(
    Math.max(...group.findings.map(({ affectedNodeCount }) => affectedNodeCount)),
  );
  return `${[pages.join(", ") || elements, sizeText].filter((part) => part !== "").join(". ")}.`;
}

/** Ampliación de la captura alrededor del problema. */
function Crop({
  analysisId,
  title,
  capture,
  box,
}: {
  readonly analysisId: string;
  readonly title: string;
  readonly capture: Screenshot;
  readonly box: Box;
}) {
  const t = useTexts();
  const { src, failed, onError } = useCaptureSrc(analysisId, capture.index);
  if (failed || src === null) {
    return null;
  }
  const crop = cropAround(box, capture);
  const x = (value: number): string => `${String((value / crop.width) * 100)}%`;
  const y = (value: number): string => `${String((value / crop.height) * 100)}%`;
  return (
    <div
      className="crop"
      role="img"
      aria-label={t.results.detailImage(title)}
      style={{ aspectRatio: `${String(crop.width)} / ${String(crop.height)}` }}
    >
      <img
        src={src}
        alt=""
        onError={onError}
        style={{ width: x(capture.width), left: x(-crop.x), top: y(-crop.y) }}
      />
      <span
        className="capture-box"
        style={{
          left: x(box.x - crop.x),
          top: y(box.y - crop.y),
          width: x(box.width),
          height: y(box.height),
        }}
      />
    </div>
  );
}
