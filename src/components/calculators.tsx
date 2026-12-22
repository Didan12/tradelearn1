"use client";
import { useId, useState } from "react";
import { PAIRS } from "@/lib/options";
import { positionSize } from "@/lib/trading-math";

const num = (n: number, digits = 2) => n.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: digits > 2 ? 0 : digits });

function Num({ label, value, set, hint, step = "any" }: { label: string; value: string; set: (v: string) => void; hint?: string; step?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">{label}</label>
      <input id={id} className="field num" type="number" min="0" step={step} inputMode="decimal" value={value} onChange={(e) => set(e.target.value)} aria-describedby={hint ? `${id}-h` : undefined} />
      {hint && <p id={`${id}-h`} className="mt-1 text-[13px] text-dim">{hint}</p>}
    </div>
  );
}

const forexPairs = PAIRS.filter((p) => !p.startsWith("XA"));

export function PositionSizeCalculator() {
  const [balance, setBalance] = useState("2000");
  const [risk, setRisk] = useState("1");
  const [stop, setStop] = useState("25");
  const [pair, setPair] = useState<string>("EUR/USD");
  const [rate, setRate] = useState("");
  const pairId = useId();
  const quote = pair.split("/")[1]!;
  const needsRate = quote !== "USD";
  const result = positionSize({ balance: +balance, riskPct: +risk, stopPips: +stop, pair, quoteToAccount: needsRate ? +rate : 1 });

  return (
    <div className="panel grid overflow-hidden md:grid-cols-[1.1fr_1fr]">
      <div className="grid content-start gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <Num label="Account balance (USD)" value={balance} set={setBalance} />
        <Num label="Risk per trade (%)" value={risk} set={setRisk} step="0.1" />
        <div>
          <label htmlFor={pairId} className="mb-1 block text-sm font-medium">Pair</label>
          <select id={pairId} className="field" value={pair} onChange={(e) => { setPair(e.target.value); setRate(""); }}>{forexPairs.map((p) => <option key={p}>{p}</option>)}</select>
        </div>
        <Num label="Stop distance (pips)" value={stop} set={setStop} />
        {needsRate && <div className="sm:col-span-2"><Num label={`Value of 1 ${quote} in USD`} value={rate} set={setRate} hint={`Look up the current ${quote} rate. We don't have live prices to fill this in.`} /></div>}
      </div>
      <div className="border-t bg-raised p-5 sm:p-6 md:border-l md:border-t-0" aria-live="polite">
        {result ? (
          <>
            <p className="text-sm text-soft">Position size</p>
            <p className="num mt-1 text-4xl font-semibold">{num(Math.floor(result.lots * 100) / 100)} <span className="text-lg font-normal text-soft">lots</span></p>
            <p className="num mt-1 text-sm text-soft">{num(result.units, 0)} units before rounding down</p>
            <dl className="num mt-5 grid gap-2 text-[15px]">
              <div className="flex justify-between gap-4 border-t pt-2"><dt className="text-soft">Most you should lose at the stop</dt><dd className="font-semibold">${num(result.riskAmount)}</dd></div>
              <div className="flex justify-between gap-4 border-t pt-2"><dt className="text-soft">Each pip is worth</dt><dd className="font-semibold">${num(result.pipValue)}</dd></div>
            </dl>
            {result.lots < 0.01 && <p className="mt-4 text-sm text-accent">This is below 0.01 lots, the smallest size at many brokers. The trade is too big for the account.</p>}
            {+risk > 2 && <p className="mt-4 text-sm text-accent">Risking {risk}% each time, ten losses in a row would leave about {num(100 * (1 - +risk / 100) ** 10, 0)}% of the account.</p>}
          </>
        ) : <p className="text-soft">{needsRate && !rate ? `Enter the ${quote} rate to see the size.` : "Enter a number above zero in each field."}</p>}
        <p className="mt-5 text-[13px] text-dim">Excludes spread, commission and slippage, so a real loss can be larger.</p>
      </div>
    </div>
  );
}

export function LeverageExplorer() {
  const [leverage, setLeverage] = useState(30);
  const [move, setMove] = useState(0.5);
  const a = useId(), b = useId();
  const deposit = 1000;
  const loss = deposit * leverage * (move / 100);
  const share = Math.min(100, (100 * loss) / deposit);
  return (
    <div className="panel p-5 sm:p-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor={a} className="flex justify-between text-sm font-medium">Leverage used <span className="num">{leverage}:1</span></label><input id={a} type="range" min="1" max="200" value={leverage} onChange={(e) => setLeverage(+e.target.value)} className="mt-2 w-full accent-accent" /></div>
        <div><label htmlFor={b} className="flex justify-between text-sm font-medium">Price moves against you by <span className="num">{move.toFixed(1)}%</span></label><input id={b} type="range" min="0.1" max="5" step="0.1" value={move} onChange={(e) => setMove(+e.target.value)} className="mt-2 w-full accent-accent" /></div>
      </div>
      <div className="mt-6" aria-live="polite">
        <div className="h-5 overflow-hidden rounded bg-line"><div className="h-full rounded bg-down" style={{ width: `${share}%` }} /></div>
        <p className="num mt-3">A $1,000 deposit controlling ${num(deposit * leverage, 0)} loses <strong>${num(loss, 0)}</strong>{loss >= deposit ? ". The whole deposit is gone, and the broker would have closed the trade." : `, or ${num(share, 0)}% of the deposit.`}</p>
      </div>
    </div>
  );
}
