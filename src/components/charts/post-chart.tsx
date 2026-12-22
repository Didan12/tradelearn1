import { CandleChart } from "./candle-chart";
import { candlesThrough } from "./candles";

const SHAPES: Record<string, [number, number][]> = {
  bullish: [[0, 2], [6, 5], [10, 3.4], [17, 7], [22, 4.9], [29, 8.4], [33, 6.8], [37, 8.6]],
  bearish: [[0, 9], [6, 6], [10, 7.8], [17, 4.4], [22, 6.4], [30, 3.2], [34, 4.7], [37, 4.2]],
  neutral: [[0, 5], [5, 8], [12, 2.4], [19, 8.2], [27, 2.2], [33, 6.4], [37, 5]],
};

/** Generated chart for seeded posts only. Never used for a member's own post. */
export function SamplePostChart({ seed, bias, title }: { seed: number; bias: string | null; title: string }) {
  const shape = SHAPES[bias ?? "neutral"] ?? SHAPES.neutral!;
  const prices = shape.map((p) => p[1]);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  return (
    <figure>
      <CandleChart candles={candlesThrough(shape, seed, 0.9)} height={300} label={`Generated example chart for: ${title}`}
        levels={[
          { from: hi - 0.1, to: hi + 0.4, label: "Resistance", tone: "down", side: bias === "bullish" ? "left" : "right" },
          { from: lo - 0.3, to: lo + 0.2, label: "Support", tone: "up", side: bias === "bullish" ? "right" : "left" },
        ]} />
      <figcaption className="border-t px-4 py-2 text-[13px] text-dim">Generated example chart, not real market data</figcaption>
    </figure>
  );
}
