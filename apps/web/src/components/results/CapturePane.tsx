import { useEffect, useId, useRef, useState } from "react";
import type { Box, Screenshot } from "@pink-bridge/shared";
import { useTexts } from "../../i18n/index.js";
import { boxesIn, type ProblemGroup } from "./groups.js";
import { spreadPins } from "./pins.js";
import { useCaptureSrc } from "./useCaptureSrc.js";
import { useProblemTitle } from "./useProblemTitle.js";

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
  const titleOf = useProblemTitle();
  const selectId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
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
              {selected?.boxes.map((box) => (
                <span
                  key={`${String(box.x)}-${String(box.y)}-${String(box.width)}-${String(box.height)}`}
                  className="capture-box"
                  aria-hidden="true"
                  style={boxStyle(box, capture)}
                />
              ))}
              {marked.map(({ group }, position) => {
                const spot = spots[position];
                return (
                  <button
                    key={group.key}
                    id={`punto-${String(group.number)}`}
                    type="button"
                    className="pin"
                    aria-label={t.results.pin(group.number, titleOf(group))}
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
          {marked.length > 0 && <p className="hint">{t.results.captureHint}</p>}
        </>
      )}
    </section>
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
