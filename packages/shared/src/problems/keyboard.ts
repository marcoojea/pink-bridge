import type { KeyboardPath } from "../analysis.js";
import { spreadPins } from "./pins.js";

/** Una parada dibujada: su número, dónde va el centro y si tiene algún problema. */
export interface KeyboardMark {
  readonly number: number;
  readonly x: number;
  readonly y: number;
  readonly failed: boolean;
}

/**
 * Sitio de cada número del camino, en las coordenadas de la captura. `gap` es el lado del número
 * en esas mismas coordenadas. Las paradas que no se ven conservan su número, pero no se dibujan.
 */
export function keyboardMarks(
  path: KeyboardPath,
  gap: number,
  size: { readonly width: number; readonly height: number },
): KeyboardMark[] {
  const seen = path.stops.flatMap(({ box, problem }, index) =>
    box === null ? [] : [{ number: index + 1, box, failed: problem !== undefined }],
  );
  const spots = spreadPins(
    seen.map(({ box }) => box),
    gap,
    size,
  );
  return seen.map(({ number, box, failed }, index) => ({
    number,
    failed,
    x: spots[index]?.x ?? box.x,
    y: spots[index]?.y ?? box.y,
  }));
}
