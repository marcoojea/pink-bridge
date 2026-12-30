import type { Box } from "@pink-bridge/shared";

const RATIO = 5 / 2;
/** Aire alrededor del elemento, para que se reconozca dónde está. */
const MARGIN = 1.6;
const MIN_WIDTH = 240;

/** Trozo apaisado de la captura que rodea un elemento, sin salirse de ella. */
export function cropAround(
  box: Box,
  capture: { readonly width: number; readonly height: number },
): Box {
  const width = Math.min(
    Math.max(box.width * MARGIN, box.height * MARGIN * RATIO, MIN_WIDTH),
    capture.width,
  );
  const height = Math.min(width / RATIO, capture.height);
  const place = (start: number, size: number, crop: number, max: number): number =>
    Math.max(0, Math.min(start + size / 2 - crop / 2, max - crop));
  return {
    x: place(box.x, box.width, width, capture.width),
    y: place(box.y, box.height, height, capture.height),
    width,
    height,
  };
}
