/** Units of the quote currency in one pip. */
export function pipSize(pair: string) {
  if (pair.startsWith("XAU")) return 0.1;
  if (pair.startsWith("XAG")) return 0.01;
  return pair.endsWith("JPY") ? 0.01 : 0.0001;
}

/**
 * Position size in units of the base currency.
 * `quoteToAccount` converts one unit of the quote currency into the account currency.
 */
export function positionSize(input: {
  balance: number; riskPct: number; stopPips: number; pair: string; quoteToAccount: number;
}) {
  const { balance, riskPct, stopPips, pair, quoteToAccount } = input;
  if (![balance, riskPct, stopPips, quoteToAccount].every((n) => Number.isFinite(n) && n > 0)) return null;
  const riskAmount = balance * (riskPct / 100);
  const units = riskAmount / (stopPips * pipSize(pair) * quoteToAccount);
  return { riskAmount, units, lots: units / 100_000, pipValue: riskAmount / stopPips };
}

/** Planned reward divided by planned risk, or null when there is no target. */
export function rewardToRisk(t: { entry: number; stopLoss: number; takeProfit: number | null }) {
  const risk = Math.abs(t.entry - t.stopLoss);
  if (t.takeProfit === null || risk === 0) return null;
  return Math.abs(t.takeProfit - t.entry) / risk;
}

/** Gain needed to get back to the starting balance after losing `lossPct` percent. */
export const recoveryPct = (lossPct: number) => (100 * lossPct) / (100 - lossPct);

/** Percent of the account left after `n` straight losses, each risking `riskPct` of what remains. */
export const afterLosses = (riskPct: number, n: number) => 100 * (1 - riskPct / 100) ** n;

/** Win rate at which a strategy breaks even before costs. */
export const breakevenWinRate = (rr: number) => 100 / (1 + rr);
