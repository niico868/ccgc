/**
 * The curved edges between sections, and the garlands that hang along them.
 * One definition is used twice: by CurvedEdge (the shape the section is cut to) and by
 * scripts/build-garlands.mjs (the SVG garland drawn along the same line), so they always meet.
 *
 * Each curve is a list of [across, down] points, both 0 to 1, joined smoothly.
 */
export const CURVES = {
  /** Shallow, for the line under the menu bar. */
  nav: [
    [0, 0.35],
    [0.2, 0.75],
    [0.43, 0.3],
    [0.7, 0.95],
    [1, 0.4],
  ],
  /** One long drape to the left, a peak, and a short drape. */
  drape: [
    [0, 0.12],
    [0.3, 0.98],
    [0.66, 0.1],
    [0.84, 0.62],
    [1, 0.3],
  ],
  /** A slow S that ends low. */
  sweep: [
    [0, 0.75],
    [0.24, 0.12],
    [0.6, 0.9],
    [0.86, 0.5],
    [1, 0.62],
  ],
  /** Three uneven swags. */
  swags: [
    [0, 0.1],
    [0.15, 0.7],
    [0.31, 0.12],
    [0.55, 1],
    [0.76, 0.18],
    [0.9, 0.62],
    [1, 0.25],
  ],
  /** Pulled up high right of the middle. */
  rise: [
    [0, 0.5],
    [0.18, 0.95],
    [0.63, 0.05],
    [0.88, 0.85],
    [1, 0.6],
  ],
  /** One wide dip. */
  valley: [
    [0, 0.08],
    [0.45, 0.92],
    [0.7, 0.72],
    [1, 0.05],
  ],
} satisfies Record<string, [number, number][]>;

export type CurveName = keyof typeof CURVES;

/** How far down the edge is at `t` across the page (0 to 1). */
export function curveY(name: CurveName, t: number): number {
  const p: [number, number][] = CURVES[name];
  let i = 0;
  while (i < p.length - 2 && t > p[i + 1]![0]) i++;
  const [x0, y0] = p[i]!;
  const [x1, y1] = p[i + 1]!;
  const slope = (k: number) => {
    if (k <= 0 || k >= p.length - 1) return 0;
    // Flat at peaks and dips, so the line never overshoots them.
    const before = (p[k]![1] - p[k - 1]![1]) / (p[k]![0] - p[k - 1]![0]);
    const after = (p[k + 1]![1] - p[k]![1]) / (p[k + 1]![0] - p[k]![0]);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const w = x1 - x0;
  const u = (t - x0) / w;
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * y0 +
    (u3 - 2 * u2 + u) * w * slope(i) +
    (-2 * u3 + 3 * u2) * y1 +
    (u3 - u2) * w * slope(i + 1)
  );
}

const STEPS = 48;

/** CSS clip-path that cuts the top (or bottom) edge of a box to a curve `--edge` deep. */
export function curveClip(name: CurveName, side: "top" | "bottom", flip = false): string {
  const line = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const y = curveY(name, flip ? 1 - t : t).toFixed(3);
    return `${(t * 100).toFixed(2)}% calc(${side === "top" ? "" : "100% - var(--edge) + "}var(--edge) * ${y})`;
  });
  return side === "top"
    ? `polygon(${line.join(",")},100% 100%,0 100%)`
    : `polygon(0 0,100% 0,${line.reverse().join(",")})`;
}

/** Drawing size of each garland file. `edge` is the curve depth and `rise` the room kept above it. */
export const GARLAND_SIZES = {
  wide: { width: 1440, edge: 100, navEdge: 46, rise: 46, drop: 64 },
  narrow: { width: 480, edge: 77, navEdge: 34, rise: 42, drop: 58 },
} as const;
