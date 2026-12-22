"use client";
import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import type { MarketSnapshot } from "@/lib/market";

const LABEL = {
  live: "Live prices",
  delayed: "Delayed prices",
  sample: "Sample data. These prices are simulated and are not real market quotes.",
};

export function MarketStrip({ snapshot }: { snapshot: MarketSnapshot }) {
  const [quotes, setQuotes] = useState(snapshot.quotes);
  const [running, setRunning] = useState(false);
  const simulated = snapshot.mode === "sample";

  useEffect(() => {
    if (simulated && !matchMedia("(prefers-reduced-motion: reduce)").matches) setRunning(true);
  }, [simulated]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setQuotes((all) => {
        const pick = Math.floor(Math.random() * all.length);
        return all.map((q, i) => {
          if (i !== pick) return q;
          const base = snapshot.quotes[i]!.price;
          // Drift back towards the reference price so the sample never wanders off.
          const price = q.price + (base - q.price) * 0.1 + (Math.random() - 0.5) * base * 0.00025;
          return { ...q, price, changePct: (price / q.history[0]! - 1) * 100, history: [...q.history.slice(0, -1), price] };
        });
      });
    }, 1600);
    return () => clearInterval(timer);
  }, [running, snapshot]);

  return (
    <div>
      <div className="grid gap-px overflow-hidden rounded-[10px] border bg-line sm:grid-cols-2 lg:grid-cols-3">
        {quotes.map((q) => {
          const up = q.changePct >= 0;
          const lo = Math.min(...q.history), hi = Math.max(...q.history);
          const d = q.history.map((p, i) => `${i ? "L" : "M"}${((i / (q.history.length - 1)) * 100).toFixed(1)},${(34 - ((p - lo) / (hi - lo || 1)) * 30).toFixed(1)}`).join("");
          return (
            <div key={q.symbol} className="flex items-center justify-between gap-4 bg-panel px-5 py-4">
              <div>
                <p className="font-semibold">{q.symbol}</p>
                <p className="text-[13px] text-dim">{q.name}</p>
              </div>
              <svg viewBox="0 0 100 36" className="hidden h-9 w-20 min-[400px]:block" aria-hidden preserveAspectRatio="none">
                <path d={d} fill="none" stroke={up ? "var(--color-up)" : "var(--color-down)"} strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="num text-right">
                <p className="text-lg font-semibold">{q.price.toFixed(q.digits)}</p>
                <p className={`text-sm ${up ? "text-up-text" : "text-down-text"}`}>{up ? "▲ +" : "▼ −"}{Math.abs(q.changePct).toFixed(2)}%</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <p className="font-medium text-accent">{LABEL[snapshot.mode]}</p>
        {simulated && (
          <button type="button" onClick={() => setRunning((r) => !r)} className="inline-flex min-h-8 items-center gap-1.5 text-soft hover:text-chalk">
            {running ? <Pause size={14} aria-hidden /> : <Play size={14} aria-hidden />} {running ? "Pause simulation" : "Run simulation"}
          </button>
        )}
      </div>
    </div>
  );
}
