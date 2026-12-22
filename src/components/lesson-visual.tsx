import type { ReactNode } from "react";
import { afterLosses, recoveryPct } from "@/lib/trading-math";
import { seededRandom } from "@/lib/market";
import { LeverageExplorer, PositionSizeCalculator } from "./calculators";
import { CandleChart } from "./charts/candle-chart";
import { candlesThrough } from "./charts/candles";
import { LineChart } from "./line-chart";

const Pad = ({ children }: { children: ReactNode }) => <div className="p-5 sm:p-8">{children}</div>;
const Arrow = () => <span aria-hidden className="self-center text-2xl text-dim max-sm:rotate-90">→</span>;
const Step = ({ top, big, sub }: { top: string; big: string; sub: string }) => (
  <div className="grow basis-0 rounded-lg border bg-panel p-4 text-center"><p className="text-sm text-dim">{top}</p><p className="num my-1 text-xl font-semibold">{big}</p><p className="text-sm text-soft">{sub}</p></div>
);

const uptrend = candlesThrough([[0, 2], [6, 5], [10, 3.4], [17, 7.2], [22, 5.2], [29, 9.2], [34, 7.3], [38, 8.4]], 5, 0.8);
const sr = candlesThrough([[0, 6], [5, 2.2], [11, 7], [17, 2.3], [24, 7.1], [27, 5.6], [32, 9], [36, 7.2], [41, 10]], 12, 0.7);
const range = candlesThrough([[0, 5], [5, 8], [11, 2.4], [18, 8.1], [25, 2.3], [32, 8], [37, 5]], 8, 0.8);
const plan = candlesThrough([[0, 7], [7, 3.2], [13, 6], [19, 3.3], [22, 4.4], [31, 7.7], [35, 7.1]], 17, 0.7);

const CandleAnatomy = () => (
  <div className="grid grid-cols-2 gap-2 p-5 sm:p-8">
    {([["Closed higher", "var(--color-up)", "Close", "Open"], ["Closed lower", "var(--color-down)", "Open", "Close"]] as const).map(([title, color, top, bottom]) => (
      <div key={title}>
        <p className="text-center font-semibold">{title}</p>
        <div className="relative mx-auto mt-3 h-64 w-full max-w-60">
          <span className="absolute left-1/3 top-[4%] h-[92%] w-0.5 -translate-x-1/2" style={{ background: color }} />
          <span className="absolute left-1/3 top-1/4 h-1/2 w-10 -translate-x-1/2 rounded-sm sm:w-14" style={{ background: color }} />
          {[["High", 4], [top, 25], ["Body", 50], [bottom, 75], ["Low", 96]].map(([t, at]) => (
            <span key={t} className="absolute left-[58%] -translate-y-1/2 font-hand text-[15px]" style={{ top: `${at}%` }}>{t}</span>
          ))}
        </div>
      </div>
    ))}
  </div>
);

function Bars({ rows, max, unit }: { rows: [string, number][]; max: number; unit: string }) {
  return (
    <div className="grid gap-3">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[6.5rem_1fr] items-center gap-3 text-[15px]">
          <span className="text-soft">{label}</span>
          <div className="flex items-center gap-2"><span className="h-5 rounded-r bg-up" style={{ width: `${(78 * value) / max}%` }} /><span className="num whitespace-nowrap font-semibold">{Math.round(value)}{unit}</span></div>
        </div>
      ))}
    </div>
  );
}

function equity(seed: number, trades = 100) {
  const random = seededRandom(seed);
  let total = 0;
  return [0, ...Array.from({ length: trades }, () => +(total += random() < 0.45 ? 1.5 : -1).toFixed(1))];
}

const Paper = ({ rows }: { rows: [string, string][] }) => (
  <dl className="mx-auto max-w-xl rounded-lg border bg-panel px-5 py-2">
    {rows.map(([k, v]) => <div key={k} className="grid gap-x-4 border-b py-2.5 last:border-0 sm:grid-cols-[8.5rem_1fr]"><dt className="text-[15px] text-dim">{k}</dt><dd className="font-hand text-base">{v}</dd></div>)}
  </dl>
);

/** One bespoke figure per lesson. Everything here is invented for teaching, never market data. */
const VISUALS: Record<string, () => ReactNode> = {
  "what-is-forex": () => <Pad><div className="flex flex-col gap-3 sm:flex-row"><Step top="You pay" big="$1,085" sub="and receive €1,000" /><Arrow /><Step top="EUR/USD moves" big="1.0850 → 1.0950" sub="The euro gained 1 cent" /><Arrow /><Step top="You sell €1,000" big="$1,095" sub="$10 more, before costs" /></div></Pad>,
  "currency-pairs": () => (
    <Pad><div className="num flex flex-wrap items-start justify-center gap-x-3 gap-y-6 text-center text-3xl font-semibold sm:text-5xl">
      {[["EUR", "Base: always 1 unit"], ["/", ""], ["USD", "Quote: the price currency"], ["=", ""], ["1.0850", "$1.0850 buys €1"]].map(([a, b]) => <div key={a}><p>{a}</p>{b && <p className="mt-2 w-28 font-hand text-[15px] font-normal leading-tight text-accent">{b}</p>}</div>)}
    </div></Pad>
  ),
  "pips-lots-leverage": () => (
    <Pad>
      <div className="num flex flex-wrap justify-center gap-x-12 gap-y-6 pb-8 text-center">
        {[["EUR/USD", "1.085", "2"], ["USD/JPY", "149.6", "2"]].map(([pair, head, digit]) => (
          <div key={pair}><p className="text-sm text-dim">{pair}</p><p className="text-4xl font-semibold sm:text-5xl">{head}<span className="border-b-4 border-accent text-accent">{digit}</span></p><p className="mt-2 font-hand text-[15px]">this digit is the pip</p></div>
        ))}
      </div>
      <LeverageExplorer />
    </Pad>
  ),
  "bid-ask-spread": () => (
    <Pad><div className="num mx-auto grid max-w-md gap-1 text-center">
      <div className="rounded-t-lg border bg-panel p-4"><p className="text-sm text-dim">Ask: you buy here</p><p className="text-3xl font-semibold">1.0851</p></div>
      <div className="bg-accent/15 py-3 font-hand text-accent">1 pip spread: the cost of the trade</div>
      <div className="rounded-b-lg border bg-panel p-4"><p className="text-3xl font-semibold">1.0850</p><p className="text-sm text-dim">Bid: you sell here</p></div>
    </div></Pad>
  ),
  "candlestick-basics": CandleAnatomy,
  "support-resistance": () => <CandleChart candles={sr} label="Price bouncing twice from support, stalling twice at resistance, then breaking through and retesting it"
    levels={[{ from: 1.6, to: 2.4, label: "Support zone", tone: "up", side: "right" }, { from: 6.8, to: 7.6, label: "Resistance zone", tone: "down" }]}
    notes={[{ at: 5, price: 1.7, text: "bounce", place: "below" }, { at: 17, price: 1.7, text: "bounce", place: "below" }, { at: 36, price: 6.9, text: "now support", place: "below" }]} pad={0.17} />,
  "market-structure": () => <CandleChart candles={uptrend} label="An uptrend with higher highs and higher lows marked" pad={0.17}
    path={[[0, 2], [6, 5], [10, 3.4], [17, 7.2], [22, 5.2], [29, 9.2], [34, 7.3]]}
    notes={[{ at: 6, price: 5.3, text: "high" }, { at: 10, price: 3, text: "low", place: "below" }, { at: 17, price: 7.6, text: "higher high" }, { at: 22, price: 4.8, text: "higher low", place: "below" }, { at: 29, price: 9.6, text: "higher high" }, { at: 34, price: 6.9, text: "key low", place: "below" }]} />,
  "trends-ranges": () => (
    <div className="grid gap-px bg-line md:grid-cols-2">
      <div className="bg-board"><p className="px-5 pt-4 font-semibold">Trend: price travels</p><CandleChart candles={uptrend} height={460} label="A trending market with pullbacks" pad={0.16} notes={[{ at: 10, price: 3, text: "pullback", place: "below" }, { at: 22, price: 4.8, text: "pullback", place: "below" }]} /></div>
      <div className="bg-board"><p className="px-5 pt-4 font-semibold">Range: price goes back and forth</p><CandleChart candles={range} height={460} label="A ranging market between two levels" pad={0.16} levels={[{ from: 8.1, label: "Top of range", tone: "down" }, { from: 2.2, label: "Bottom of range", tone: "up" }]} notes={[{ at: 21.5, price: 5.2, text: "no clear edge here", dot: false }]} /></div>
    </div>
  ),
  "technical-analysis": () => <CandleChart candles={candlesThrough([[0, 8], [9, 3.4], [14, 4.4], [18, 3.2], [28, 7.6], [32, 6.7], [42, 9.6]], 9, 0.9)} average={9} label="A chart with a nine-period moving average that turns after price" pad={0.16}
    notes={[{ at: 18, price: 2.9, text: "price turns", place: "below" }, { at: 31, price: 4.6, text: "the average turns later", place: "below", dot: false }]} />,
  "fundamental-analysis": () => (
    <Pad><div className="overflow-x-auto"><table className="num w-full min-w-[30rem] text-left text-[15px]"><thead className="text-dim"><tr>{["Release", "Forecast", "Actual", "Surprise", "Typical first reaction"].map((h) => <th key={h} className="border-b py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
      <tbody>{[["Inflation, A", "3.0%", "3.0%", "None", "Small"], ["Inflation, B", "3.0%", "3.4%", "+0.4", "Currency often rises"], ["Inflation, C", "3.0%", "2.7%", "−0.3", "Currency often falls"]].map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={`border-b py-3 pr-4 ${i === 3 ? "font-semibold text-accent" : ""}`}>{c}</td>)}</tr>)}</tbody></table></div></Pad>
  ),
  "risk-management": () => (
    <div className="grid gap-8 p-5 sm:p-8 md:grid-cols-2">
      <div><p className="mb-4 font-semibold">Gain needed to recover from a loss</p><Bars max={400} unit="%" rows={[10, 20, 30, 50, 70, 80].map((l) => [`Lose ${l}%`, recoveryPct(l)])} /></div>
      <div><p className="mb-4 font-semibold">Account left after 10 straight losses</p><Bars max={100} unit="%" rows={[1, 2, 5, 10, 20].map((r) => [`Risk ${r}%`, afterLosses(r, 10)])} /></div>
    </div>
  ),
  "stop-loss-take-profit": () => <CandleChart candles={plan} pad={0.17} label="A long trade with entry above support, a stop below it and a target before resistance"
    levels={[{ from: 4.4, to: 7.4, label: "+2.1R", tone: "up", range: [22, 35.5] }, { from: 3, to: 4.4, label: "Entry", tone: "down", side: "right", range: [22, 35.5] }]}
    notes={[{ at: 7, price: 2.9, text: "support", place: "below" }, { at: 27, price: 3, text: "Stop: idea is wrong", place: "below", dot: false }]} />,
  "position-sizing": () => <Pad><PositionSizeCalculator /></Pad>,
  "trading-psychology": () => (
    <Pad><ol className="grid gap-3 sm:grid-cols-4">{[["A loss", "It hurts, even when it was planned."], ["An urge", "“I'll make it back now.”"], ["A rushed trade", "Bigger size, no setup."], ["A bigger loss", "And the loop starts again."]].map(([a, b], i) => <li key={a} className="relative rounded-lg border bg-panel p-4"><p className="font-semibold">{a}</p><p className="mt-1 text-[15px] text-soft">{b}</p>{i === 0 && <p className="mt-3 border-t border-dashed border-accent pt-2 font-hand text-accent">Break it here: step away for an hour</p>}</li>)}</ol></Pad>
  ),
  "trading-plan": () => <Pad><Paper rows={[["Markets", "EUR/USD and GBP/USD only"], ["Hours", "08:00–11:00 London, Tuesday to Thursday"], ["Setup", "D1 making higher lows, price in an H4 support zone"], ["Entry", "H4 candle closes back above the zone"], ["Stop", "Below the zone and the last wick"], ["Target", "Next H4 zone, at least 1.5R away"], ["Risk", "0.5% per trade. Stop at −1% for the day"], ["No trade if", "Big news within the hour, or slept badly"], ["Review", "Sunday, 30 minutes"]]} /></Pad>,
  backtesting: () => <CandleChart candles={candlesThrough([[0, 4], [8, 7], [15, 3], [24, 6.4], [30, 4.8], [38, 8], [44, 5.4], [54, 9]], 14, 0.9)} pad={0.2} label="Past data split into a larger design portion and a smaller portion kept for one final check"
    levels={[{ from: 1.6, to: 9.8, label: "Design your rules here", tone: "plain", range: [-0.5, 37.5] }, { from: 1.6, to: 9.8, label: "Check once here", tone: "accent", range: [37.5, 54.5] }]} />,
  "trading-journal": () => <Pad><Paper rows={[["Trade", "GBP/USD, short, H1"], ["Plan", "Entry 1.2730, stop 1.2750, target 1.2690 (2R)"], ["Risk", "0.5%"], ["Why", "Lower high at yesterday's resistance, H1 closed back below it"], ["Felt", "Impatient. Second trade of the morning"], ["Result", "−1R"], ["Lesson", "Setup was valid, but I entered before the candle closed"]]} /></Pad>,
  "building-consistency": () => <Pad><LineChart label="Two simulated results from identical rules over 100 trades, ending at different totals" xLabels={Array.from({ length: 101 }, (_, i) => `Trade ${i}`)} series={[{ name: "Run A", color: "var(--color-up)", values: equity(19) }, { name: "Run B", color: "var(--color-down)", values: equity(3) }]} /></Pad>,
};

export function LessonVisual({ slug, caption }: { slug: string; caption: string }) {
  const Visual = VISUALS[slug];
  if (!Visual) return null;
  return (
    <figure className="overflow-hidden rounded-[10px] border bg-board">
      <Visual />
      <figcaption className="border-t px-5 py-3 text-[15px] text-soft">{caption}</figcaption>
    </figure>
  );
}
