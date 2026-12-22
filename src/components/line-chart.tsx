"use client";
import { useRef, useState } from "react";

type Series = { name: string; color: string; values: number[] };

/** Line chart in R with a crosshair readout. Labels are HTML so they stay legible on phones. */
export function LineChart({ series, xLabels, label, height = 240 }: { series: Series[]; xLabels: string[]; label: string; height?: number }) {
  const [at, setAt] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const n = xLabels.length;
  const all = series.flatMap((s) => s.values).concat(0);
  const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1;
  const x = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const y = (v: number) => 6 + ((hi - v) / span) * 88;
  const fmt = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}R`;
  const move = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    setAt(Math.max(0, Math.min(n - 1, Math.round(((clientX - r.left) / r.width) * (n - 1)))));
  };
  return (
    <div>
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-4 text-sm text-soft">
          {series.map((s) => <li key={s.name} className="flex items-center gap-2"><span aria-hidden className="h-0.5 w-5" style={{ background: s.color }} />{s.name}</li>)}
        </ul>
      )}
      <div className="flex gap-3">
        <div className="num relative w-12 shrink-0 text-right text-[13px] text-dim" aria-hidden>
          {[...new Set([hi, 0, lo])].filter((v) => v === 0 || Math.abs(y(v) - y(0)) > 10).map((v) => <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(v)}%` }}>{fmt(v)}</span>)}
        </div>
        <div ref={box} className="relative grow touch-pan-y" style={{ height }} tabIndex={0} role="img" aria-label={label}
          onPointerMove={(e) => move(e.clientX)} onPointerDown={(e) => move(e.clientX)} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
          onKeyDown={(e) => { if (e.key === "ArrowRight") setAt((i) => Math.min(n - 1, (i ?? -1) + 1)); if (e.key === "ArrowLeft") setAt((i) => Math.max(0, (i ?? n) - 1)); }}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <line x1="0" x2="100" y1={y(0)} y2={y(0)} stroke="var(--color-edge)" vectorEffect="non-scaling-stroke" />
            {series.map((s) => <path key={s.name} d={s.values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(2)},${y(v).toFixed(2)}`).join("")} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
            {at !== null && <line x1={x(at)} x2={x(at)} y1="0" y2="100" stroke="var(--color-edge)" vectorEffect="non-scaling-stroke" />}
          </svg>
          {at !== null && series.map((s) => <span key={s.name} aria-hidden className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-panel" style={{ left: `${x(at)}%`, top: `${y(s.values[at]!)}%`, background: s.color }} />)}
          {at !== null && (
            <div className="num pointer-events-none absolute top-1 z-10 w-max rounded-md border bg-raised px-3 py-2 text-sm" style={x(at) > 55 ? { right: `calc(${100 - x(at)}% + 10px)` } : { left: `calc(${x(at)}% + 10px)` }}>
              <p className="text-dim">{xLabels[at]}</p>
              {series.map((s) => <p key={s.name}>{series.length > 1 && `${s.name}: `}{fmt(s.values[at]!)}</p>)}
            </div>
          )}
        </div>
      </div>
      <div className="num mt-2 flex justify-between pl-15 text-[13px] text-dim" aria-hidden><span>{xLabels[0]}</span>{n > 1 && <span>{xLabels[n - 1]}</span>}</div>
    </div>
  );
}
