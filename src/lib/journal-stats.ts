import type { JournalEntry } from "@/db/schema";
import { rewardToRisk } from "./trading-math";

type Entry = Pick<
  JournalEntry,
  "pair" | "outcome" | "resultR" | "riskPct" | "entry" | "stopLoss" | "takeProfit" | "setup" | "tradedOn"
>;

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function journalStats(entries: Entry[]) {
  const closed = entries.filter((e) => e.outcome !== "open");
  const wins = closed.filter((e) => e.outcome === "win").length;
  const losses = closed.filter((e) => e.outcome === "loss").length;

  const pairs = new Map<string, number>();
  for (const e of entries) pairs.set(e.pair, (pairs.get(e.pair) ?? 0) + 1);

  const setups = new Map<string, Entry[]>();
  for (const e of closed) {
    const key = e.setup?.trim() || "No setup recorded";
    setups.set(key, [...(setups.get(key) ?? []), e]);
  }

  let running = 0;
  const cumulativeR = [...closed]
    .sort((a, b) => a.tradedOn.localeCompare(b.tradedOn))
    .map((e) => ({ date: e.tradedOn, total: +(running += e.resultR ?? 0).toFixed(2) }));

  return {
    total: entries.length,
    open: entries.length - closed.length,
    wins,
    losses,
    breakeven: closed.length - wins - losses,
    /** Share of decided trades that won. Breakeven trades are left out. */
    winRate: wins + losses ? (100 * wins) / (wins + losses) : null,
    averageRisk: mean(entries.map((e) => e.riskPct)),
    averageRewardToRisk: mean(entries.map(rewardToRisk).filter((r) => r !== null)),
    netR: closed.length ? running : null,
    pairs: [...pairs].map(([pair, count]) => ({ pair, count })).sort((a, b) => b.count - a.count),
    setups: [...setups]
      .map(([setup, es]) => ({
        setup,
        trades: es.length,
        wins: es.filter((e) => e.outcome === "win").length,
        averageR: mean(es.map((e) => e.resultR ?? 0)) ?? 0,
      }))
      .sort((a, b) => b.trades - a.trades),
    cumulativeR,
  };
}
