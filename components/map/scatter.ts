// Helpers for the scatter plot in the two-measure view: axis scales, tick marks and a smoothed trend.
// Pure functions, so they're easy to test; the drawing is in ScatterPlot.tsx.

export interface Axis {
  log: boolean; // log scale (for very skewed measures like pounds released)
  toPx: (value: number) => number; // value -> pixel position along the axis
  ticks: number[]; // values to label
}

// "Nice" round tick values covering [min, max], about `count` of them (1, 2 or 5 times a power of ten apart)
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) return [min];
  const rough = (max - min) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? 10 * power;
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) {
    ticks.push(Number(v.toPrecision(12))); // trims floating-point dust like 0.30000000000000004
  }
  return ticks;
}

// Log scales use log10(1 + value), so zeros (common in TRI pounds and high-pollution days) still plot
const logOf = (v: number) => Math.log10(1 + Math.max(v, 0));

// An axis mapping [min, max] of the values onto [start, end] pixels (end may be smaller, for the y axis)
export function makeAxis(values: number[], start: number, end: number, log = false): Axis {
  if (values.length === 0) return { log, toPx: () => start, ticks: [] };
  let min = values[0];
  let max = values[0];
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (log) {
    const lo = logOf(min);
    const hi = logOf(max);
    const span = hi - lo || 1;
    const ticks = [0, 1, 10, 100, 1_000, 10_000, 100_000, 1_000_000, 10_000_000, 100_000_000].filter(
      (t) => t >= min && t <= max
    );
    return { log, toPx: (v) => start + ((logOf(v) - lo) / span) * (end - start), ticks };
  }
  const span = max - min || 1;
  return {
    log,
    toPx: (v) => start + ((v - min) / span) * (end - start),
    ticks: niceTicks(min, max, 5),
  };
}

const median = (sorted: number[]) => {
  const n = sorted.length;
  return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
};

// A smoothed trend: counties sorted by x and split into `bins` groups of about the same size, with each
// group drawn at its median x and median y. Medians, like the rank correlation, aren't pulled around by a
// few extreme counties. Groups that share the same x (many counties at 0, for example) are merged.
export function runningMedian(x: number[], y: number[], bins = 20): { x: number; y: number }[] {
  const n = Math.min(x.length, y.length);
  if (n < 2) return [];
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => x[a] - x[b]);
  const groups = Math.max(1, Math.min(bins, Math.floor(n / 5)));
  const points: { x: number; ys: number[] }[] = [];
  for (let g = 0; g < groups; g++) {
    const members = order.slice(Math.floor((g * n) / groups), Math.floor(((g + 1) * n) / groups));
    if (members.length === 0) continue;
    const mx = median(members.map((i) => x[i]).sort((a, b) => a - b));
    const ys = members.map((i) => y[i]);
    const last = points.at(-1);
    if (last && last.x === mx) last.ys.push(...ys);
    else points.push({ x: mx, ys });
  }
  return points.map((p) => ({ x: p.x, y: median(p.ys.sort((a, b) => a - b)) }));
}

// The index of the point nearest (px, py), if it's within `radius` pixels
export function nearestPoint(
  points: { px: number; py: number }[],
  px: number,
  py: number,
  radius = 8
): number | null {
  let best: number | null = null;
  let bestDistance = radius * radius;
  points.forEach((p, i) => {
    const d = (p.px - px) ** 2 + (p.py - py) ** 2;
    if (d <= bestDistance) {
      bestDistance = d;
      best = i;
    }
  });
  return best;
}

// Short tick labels: 1,200 -> "1.2K", 3,400,000 -> "3.4M"; smaller numbers keep up to 3 decimals (0.15, 12.5)
export const compactNumber = (v: number) =>
  Math.abs(v) >= 1000
    ? new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(v)
    : new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 }).format(v);
