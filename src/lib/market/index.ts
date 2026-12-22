/**
 * Market data boundary. Pages only know this interface, so a licensed feed can be added by writing
 * one more provider and returning it from `marketData()`. `mode` travels with the prices and drives
 * the label shown to users, which keeps sample or delayed data from ever being presented as live.
 */
export type Quote = { symbol: string; name: string; price: number; changePct: number; digits: number; history: number[] };
export type MarketSnapshot = { mode: "live" | "delayed" | "sample"; quotes: Quote[] };
export interface MarketDataProvider {
  snapshot(): Promise<MarketSnapshot>;
}

export function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SAMPLE = [
  { symbol: "EUR/USD", name: "Euro / US Dollar", price: 1.0842, digits: 5, step: 0.0007, seed: 11 },
  { symbol: "GBP/USD", name: "British Pound / US Dollar", price: 1.2715, digits: 5, step: 0.0009, seed: 24 },
  { symbol: "USD/JPY", name: "US Dollar / Japanese Yen", price: 149.62, digits: 3, step: 0.11, seed: 37 },
  { symbol: "XAU/USD", name: "Gold / US Dollar", price: 2318.4, digits: 2, step: 3.4, seed: 42 },
  { symbol: "AUD/USD", name: "Australian Dollar / US Dollar", price: 0.6588, digits: 5, step: 0.0006, seed: 58 },
  { symbol: "USD/CAD", name: "US Dollar / Canadian Dollar", price: 1.3641, digits: 5, step: 0.0007, seed: 63 },
];

const sampleProvider: MarketDataProvider = {
  async snapshot() {
    return {
      mode: "sample",
      quotes: SAMPLE.map(({ step, seed, ...q }) => {
        const random = seededRandom(seed);
        const history = [q.price];
        for (let i = 0; i < 39; i++) history.unshift(history[0]! + (random() - 0.5) * 2 * step);
        return { ...q, history, changePct: (q.price / history[0]! - 1) * 100 };
      }),
    };
  },
};

export const marketData = (): MarketDataProvider => sampleProvider;
