import { seededRandom } from "@/lib/market";

export type Candle = { o: number; h: number; l: number; c: number };

/** Builds believable candles that pass through the given [index, price] turning points. */
export function candlesThrough(points: [number, number][], seed = 1, noise = 0.5): Candle[] {
  const random = seededRandom(seed);
  const last = points.at(-1)![0];
  const prices = points.map((p) => p[1]);
  const jitter = ((Math.max(...prices) - Math.min(...prices)) / 14) * noise;
  const closes: number[] = [];
  let k = 0;
  for (let i = 0; i <= last; i++) {
    while (points[k + 1] && i > points[k + 1]![0]) k++;
    const [i0, p0] = points[k]!;
    const [i1, p1] = points[k + 1] ?? points[k]!;
    const at = i1 === i0 ? p0 : p0 + ((p1 - p0) * (i - i0)) / (i1 - i0);
    closes.push(at + (points.some((p) => p[0] === i) ? 0 : (random() - 0.5) * 2 * jitter));
  }
  return closes.map((c, i) => {
    const o = i ? closes[i - 1]! : c - jitter;
    return { o, c, h: Math.max(o, c) + random() * jitter * 0.9, l: Math.min(o, c) - random() * jitter * 0.9 };
  });
}

export function scale(candles: Candle[], width: number, height: number, pad: number, include: number[] = []) {
  const lo = Math.min(...candles.map((c) => c.l), ...include);
  const hi = Math.max(...candles.map((c) => c.h), ...include);
  const step = width / candles.length;
  const inner = height * (1 - 2 * pad);
  // Rounded so that server and browser print identical markup.
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    step,
    x: (i: number) => round((i + 0.5) * step),
    y: (p: number) => round(height * pad + ((hi - p) / (hi - lo)) * inner),
  };
}
