import { describe, expect, it } from "vitest";
import { ARTICLES } from "@/content/articles";
import { BOOKS } from "@/content/books";
import { LESSONS, STAGES } from "@/content/course";
import { VIDEOS } from "@/content/videos";
import { journalStats } from "@/lib/journal-stats";
import { afterLosses, positionSize, recoveryPct, rewardToRisk } from "@/lib/trading-math";

describe("trading maths", () => {
  it("matches the worked example in the position sizing lesson", () => {
    const r = positionSize({ balance: 2000, riskPct: 1, stopPips: 25, pair: "EUR/USD", quoteToAccount: 1 })!;
    expect(r.riskAmount).toBe(20);
    expect(r.lots).toBeCloseTo(0.08);
  });
  it("uses the yen pip and converts the quote currency", () => {
    const r = positionSize({ balance: 1500, riskPct: 1, stopPips: 30, pair: "USD/JPY", quoteToAccount: 1 / 150 })!;
    expect(r.units).toBeCloseTo(7500);
  });
  it("rejects unusable input", () => expect(positionSize({ balance: 0, riskPct: 1, stopPips: 10, pair: "EUR/USD", quoteToAccount: 1 })).toBeNull());
  it("computes recovery and losing runs", () => {
    expect(recoveryPct(50)).toBe(100);
    expect(recoveryPct(80)).toBe(400);
    expect(afterLosses(10, 10)).toBeCloseTo(34.87, 1);
  });
  it("computes reward to risk for shorts and without a target", () => {
    expect(rewardToRisk({ entry: 1.273, stopLoss: 1.275, takeProfit: 1.269 })).toBeCloseTo(2);
    expect(rewardToRisk({ entry: 1, stopLoss: 0.9, takeProfit: null })).toBeNull();
  });
});

describe("journal statistics", () => {
  const e = (o: object) => ({ pair: "EUR/USD", outcome: "win" as const, resultR: 2, riskPct: 1, entry: 1.1, stopLoss: 1.09, takeProfit: 1.12, setup: "Retest", tradedOn: "2026-01-02", ...o });
  it("summarises trades", () => {
    const s = journalStats([e({}), e({ outcome: "loss", resultR: -1, tradedOn: "2026-01-01" }), e({ outcome: "breakeven", resultR: 0, setup: null, tradedOn: "2026-01-03" }), e({ outcome: "open", resultR: null, pair: "GBP/USD", riskPct: 3, takeProfit: null })]);
    expect(s).toMatchObject({ total: 4, open: 1, wins: 1, losses: 1, breakeven: 1, winRate: 50, averageRisk: 1.5, netR: 1 });
    expect(s.averageRewardToRisk).toBeCloseTo(2);
    expect(s.cumulativeR.map((c) => c.total)).toEqual([-1, 1, 1]);
    expect(s.pairs[0]).toEqual({ pair: "EUR/USD", count: 3 });
    expect(s.setups.find((x) => x.setup === "Retest")).toMatchObject({ trades: 2, wins: 1, averageR: 0.5 });
  });
  it("handles an empty journal", () => expect(journalStats([])).toMatchObject({ total: 0, winRate: null, averageRisk: null, netR: null }));
});

describe("content integrity", () => {
  it("has 18 complete lessons, each in one stage", () => {
    expect(LESSONS).toHaveLength(18);
    expect(STAGES.flatMap((s) => s.lessons)).toEqual(LESSONS.map((l) => l.slug));
    for (const l of LESSONS) {
      expect(VIDEOS.some((v) => v.id === l.videoId), l.slug).toBe(true);
      expect(l.quiz).toHaveLength(4);
      for (const q of l.quiz) expect(q.options[q.answer], q.q).toBeTruthy();
    }
  });
  it("has no broken internal links", () => {
    for (const a of ARTICLES) for (const r of a.related) expect(ARTICLES.some((x) => x.slug === r), r).toBe(true);
    for (const b of BOOKS) expect(LESSONS.some((l) => l.slug === b.lesson), b.slug).toBe(true);
    expect(new Set(VIDEOS.map((v) => v.id)).size).toBe(VIDEOS.length);
  });
});
