export interface Point {
  readonly x: number;
  readonly y: number;
}

const DIRECTIONS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;

/**
 * Separa los números que se pisan: cada uno se queda en su sitio o pasa al hueco libre más
 * cercano, sin salirse de la imagen. Todo en píxeles de pantalla.
 */
export function spreadPins(
  points: readonly Point[],
  gap: number,
  size: { readonly width: number; readonly height: number },
): Point[] {
  const clamp = (value: number, max: number): number =>
    Math.max(gap / 2, Math.min(value, max - gap / 2));
  const placed: Point[] = [];
  for (const point of points) {
    const start = { x: clamp(point.x, size.width), y: clamp(point.y, size.height) };
    const isFree = ({ x, y }: Point): boolean =>
      placed.every((other) => Math.abs(other.x - x) >= gap || Math.abs(other.y - y) >= gap);
    let chosen = start;
    for (let ring = 1; !isFree(chosen) && ring <= points.length * 2; ring += 1) {
      chosen =
        DIRECTIONS.map(([dx, dy]) => ({
          x: clamp(start.x + (dx * ring * gap) / 2, size.width),
          y: clamp(start.y + (dy * ring * gap) / 2, size.height),
        })).find(isFree) ?? start;
    }
    placed.push(chosen);
  }
  return placed;
}
