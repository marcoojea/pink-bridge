import { useEffect, useId, useRef, useState } from "react";
import {
  boxesIn,
  keyboardMarks,
  problemTitle,
  spreadPins,
  type Box,
  type KeyboardPath,
  type ProblemGroup,
  type Screenshot,
} from "@pink-bridge/shared";
import { useLanguage, useTexts } from "../../i18n/index.js";
import { useCaptureSrc } from "./useCaptureSrc.js";

/** Zona pulsable de cada número, en píxeles de pantalla. */
const PIN_SIZE = 44;
/** El número va por fuera de la esquina para no tapar lo que señala. */
const PIN_OFFSET = 12;
const percent = (value: number, total: number): string => `${String((value / total) * 100)}%`;

/** La página tal y como se veía, con un número en cada problema. */
export function CapturePane({
  analysisId,
  captures,
  capture,
  groups,
  selectedKey,
  onCapture,
  onSelect,
}: {
  readonly analysisId: string;
  readonly captures: readonly Screenshot[];
  readonly capture: Screenshot;
  readonly groups: readonly ProblemGroup[];
  readonly selectedKey: string | null;
  readonly onCapture: (capture: Screenshot) => void;
  readonly onSelect: (key: string) => void;
}) {
  const t = useTexts();
  const language = useLanguage();
  const selectId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const path = showKeyboard ? capture.keyboard : undefined;
  const { src, failed, onError } = useCaptureSrc(analysisId, capture.index);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !("ResizeObserver" in window)) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) {
        setWidth(entry.contentRect.width);
      }
    });
    observer.observe(frame);
    return () => {
      observer.disconnect();
    };
  }, [failed]);

  const scale = width / capture.width;
  const marked = groups.flatMap((group) => {
    const boxes = boxesIn(group, capture, captures);
    const [first] = boxes;
    return first ? [{ group, boxes, first }] : [];
  });
  const spots = spreadPins(
    marked.map(({ first }) => ({
      x: Math.max(0, first.x) * scale - PIN_OFFSET,
      y: Math.max(0, first.y) * scale - PIN_OFFSET,
    })),
    PIN_SIZE,
    { width, height: capture.height * scale },
  );
  const selected = marked.find(({ group }) => group.key === selectedKey);
  const selectedTop = selected ? selected.first.y / capture.height : null;

  // Lleva el sitio elegido a la vista moviendo solo la captura, nunca la página.
  useEffect(() => {
    const scroller = scrollRef.current;
    const frame = frameRef.current;
    if (scroller && frame && selectedTop !== null) {
      scroller.scrollTop = selectedTop * frame.clientHeight - scroller.clientHeight / 3;
    }
  }, [selectedTop, capture.index]);

  const nameOf = (item: Screenshot): string =>
    `${item.pageUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")} · ${t.results.size[item.viewport]}`;

  return (
    <section className="capture-pane" aria-label={t.results.captureTitle}>
      {captures.length > 1 && (
        <div className="field">
          <label htmlFor={selectId}>{t.results.chooseCapture}</label>
          <select
            id={selectId}
            value={capture.index}
            onChange={(event) => {
              const next = captures.find((item) => String(item.index) === event.target.value);
              if (next) {
                onCapture(next);
              }
            }}
          >
            {captures.map((item) => (
              <option key={item.index} value={item.index}>
                {nameOf(item)}
              </option>
            ))}
          </select>
        </div>
      )}
      {capture.keyboard !== undefined && !failed && (
        <button
          type="button"
          className="secondary keyboard-toggle"
          aria-pressed={showKeyboard}
          onClick={() => {
            setShowKeyboard(!showKeyboard);
          }}
        >
          {t.results.showKeyboard}
        </button>
      )}
      {failed ? (
        <p role="alert" className="notice">
          {t.results.captureFailed}
        </p>
      ) : (
        <>
          <div
            ref={scrollRef}
            className="capture-scroll"
            role="region"
            aria-label={t.results.captureScroll}
            // El desplazamiento propio tiene que poder usarse solo con el teclado.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
          >
            <div
              ref={frameRef}
              className={`capture-frame capture-frame-${capture.viewport}`}
              style={{ aspectRatio: `${String(capture.width)} / ${String(capture.height)}` }}
            >
              {src === null ? (
                <p role="status" className="hint">
                  {t.results.captureLoading}
                </p>
              ) : (
                <img
                  src={src}
                  alt={t.results.captureAlt(t.results.size[capture.viewport], capture.pageUrl)}
                  width={capture.width}
                  height={capture.height}
                  onError={onError}
                />
              )}
              {path && <KeyboardOverlay path={path} capture={capture} scale={scale} />}
              {!path &&
                selected?.boxes.map((box) => (
                  <span
                    key={`${String(box.x)}-${String(box.y)}-${String(box.width)}-${String(box.height)}`}
                    className="capture-box"
                    aria-hidden="true"
                    style={boxStyle(box, capture)}
                  />
                ))}
              {!path &&
                marked.map(({ group }, position) => {
                  const spot = spots[position];
                  return (
                    <button
                      key={group.key}
                      id={`punto-${String(group.number)}`}
                      type="button"
                      className="pin"
                      aria-label={t.results.pin(group.number, problemTitle(group.ruleId, language))}
                      aria-pressed={group.key === selectedKey}
                      onClick={() => {
                        onSelect(group.key);
                      }}
                      style={
                        spot && {
                          left: percent(spot.x, width),
                          top: percent(spot.y, capture.height * scale),
                        }
                      }
                    >
                      <span aria-hidden="true">{group.number}</span>
                    </button>
                  );
                })}
            </div>
          </div>
          {path && (
            <>
              <p role="status">{t.results.keyboardSummary(path)}</p>
              <p className="hint">{t.results.keyboardLegend}</p>
            </>
          )}
          {!path && marked.length > 0 && <p className="hint">{t.results.captureHint}</p>}
        </>
      )}
    </section>
  );
}

/** Lado de cada número del recorrido, en píxeles de pantalla. */
const STOP_SIZE = 26;

/** Solo el dibujo: lo que cuenta está escrito debajo de la captura. */
function KeyboardOverlay({
  path,
  capture,
  scale,
}: {
  readonly path: KeyboardPath;
  readonly capture: Screenshot;
  readonly scale: number;
}) {
  const side = STOP_SIZE / scale;
  const marks = keyboardMarks(path, side, capture);
  const missed = path.unreachable.map((box) => ({ box, x: box.x + box.width, y: box.y }));
  return (
    <svg
      className="keyboard-path"
      viewBox={`0 0 ${String(capture.width)} ${String(capture.height)}`}
      fontSize={13 / scale}
      aria-hidden="true"
    >
      <polyline points={marks.map(({ x, y }) => `${String(x)},${String(y)}`).join(" ")} />
      {missed.map(({ box, x, y }) => (
        <g key={`${String(box.x)}-${String(box.y)}-${String(box.width)}-${String(box.height)}`}>
          <rect className="keyboard-missed-halo" {...box} />
          <rect className="keyboard-missed" {...box} />
          <rect
            className="keyboard-failed"
            x={x - side / 2}
            y={y - side / 2}
            width={side}
            height={side}
          />
          <text x={x} y={y}>
            ✕
          </text>
        </g>
      ))}
      {marks.map(({ number, x, y, failed }) => (
        <g key={number}>
          {failed ? (
            <rect
              className="keyboard-failed"
              x={x - side / 2}
              y={y - side / 2}
              width={side}
              height={side}
            />
          ) : (
            <circle cx={x} cy={y} r={side / 2} />
          )}
          <text x={x} y={y}>
            {number}
          </text>
        </g>
      ))}
    </svg>
  );
}

function boxStyle(box: Box, capture: Screenshot) {
  return {
    left: percent(box.x, capture.width),
    top: percent(box.y, capture.height),
    width: percent(box.width, capture.width),
    height: percent(box.height, capture.height),
  };
}
