import { type Candle, scale } from "./candles";

export type Level = { from: number; to?: number; label: string; tone?: "up" | "down" | "accent" | "plain"; side?: "left" | "right"; range?: [number, number] };
export type Note = { at: number; price: number; text: string; place?: "above" | "below"; dot?: boolean };

const TONE = { up: "var(--color-up)", down: "var(--color-down)", accent: "var(--color-accent)", plain: "var(--color-edge)" };
const W = 800;

/**
 * Teaching chart. Shapes are SVG that stretches to fit; every label is HTML placed by percentage, so text
 * keeps a readable size on phones, where the chart also gets relatively taller.
 */
export function CandleChart({ candles, levels = [], notes = [], average, path, height = 380, label, animate, pad = 0.12 }: {
  candles: Candle[]; levels?: Level[]; notes?: Note[]; average?: number; path?: [number, number][];
  height?: number; label: string; animate?: boolean; pad?: number;
}) {
  const { x, y, step } = scale(candles, W, height, pad, levels.flatMap((l) => [l.from, l.to ?? l.from]));
  const body = Math.min(step * 0.62, 14);
  const line = (points: [number, number][]) => points.map(([i, p], k) => `${k ? "L" : "M"}${x(i)},${y(p)}`).join("");
  const mean = average
    ? candles.flatMap((_, i): [number, number][] => i + 1 < average ? [] : [[i, candles.slice(i + 1 - average, i + 1).reduce((s, c) => s + c.c, 0) / average]])
    : null;

  return (
    <div className={`relative w-full overflow-hidden ${animate ? "draw-in" : ""}`} style={{ aspectRatio: `${W} / ${height}`, minHeight: Math.min(height, 300) }} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" className="absolute inset-0 size-full [&_line]:[vector-effect:non-scaling-stroke] [&_path]:[vector-effect:non-scaling-stroke]" aria-hidden>
        {[0.2, 0.4, 0.6, 0.8].map((f) => <line key={f} x1="0" x2={W} y1={height * f} y2={height * f} stroke="var(--color-line)" />)}
        {levels.map((l, i) => {
          const [a, b] = l.range ?? [-0.5, candles.length - 0.5];
          const tone = TONE[l.tone ?? "plain"];
          const top = y(Math.max(l.from, l.to ?? l.from));
          return l.to !== undefined
            ? <rect key={i} x={x(a)} width={x(b) - x(a)} y={top} height={Math.abs(y(l.from) - y(l.to))} fill={tone} opacity="0.2" />
            : <line key={i} x1={x(a)} x2={x(b)} y1={top} y2={top} stroke={tone} strokeWidth="2" strokeDasharray="7 6" />;
        })}
        <g className="candles">
          {candles.map((c, i) => {
            const up = c.c >= c.o;
            const color = up ? TONE.up : TONE.down;
            return (
              <g key={i}>
                <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} stroke={color} strokeWidth="2" />
                <rect x={x(i) - body / 2} width={body} y={y(Math.max(c.o, c.c))} height={Math.max(2, Math.abs(y(c.o) - y(c.c)))} rx="1.5" fill={color} />
              </g>
            );
          })}
        </g>
        {mean && <path d={line(mean)} fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinejoin="round" />}
        {path && <path d={line(path)} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeDasharray="3 5" strokeLinecap="round" />}
      </svg>
      <div aria-hidden>
        {levels.map((l, i) => l.label && (
          <span key={l.label} className="note absolute max-w-[45%] -translate-y-full px-2 pb-0.5 font-hand text-[13px] leading-tight text-chalk sm:text-[15px]"
            style={{ top: `${(100 * y(Math.max(l.from, l.to ?? l.from))) / height}%`, [l.side ?? "left"]: l.range && l.side !== "right" ? `${(100 * x(l.range[0])) / W}%` : 0, "--i": i } as React.CSSProperties}>
            {l.label}
          </span>
        ))}
        {notes.map((n, i) => n.dot !== false && (
          <span key={`dot-${n.at}`} className="note absolute -ml-[5px] -mt-[5px] size-2.5 rounded-full border-2 border-chalk" style={{ left: `${(100 * x(n.at)) / W}%`, top: `${(100 * y(n.price)) / height}%`, "--i": levels.length + i } as React.CSSProperties} />
        ))}
        {notes.map((n, i) => {
          const left = (100 * x(n.at)) / W;
          return (
            <span key={n.text + n.at} className="note absolute w-max max-w-[8.5rem] font-hand text-[13px] leading-tight text-chalk sm:max-w-[11rem] sm:text-[15px]"
              style={{
                top: `${(100 * y(n.price)) / height}%`, left: `${left}%`, "--i": levels.length + i,
                transform: `translate(${left > 78 ? "-100%" : left < 14 ? "0" : "-50%"}, ${n.place === "below" ? "12px" : "calc(-100% - 12px)"})`,
                textAlign: left > 78 ? "right" : left < 14 ? "left" : "center",
              } as React.CSSProperties}>
              {n.text}
            </span>
          );
        })}
      </div>
    </div>
  );
}
