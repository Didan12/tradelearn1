import { currentUser } from "@/server/auth";
import { journalFor } from "@/server/queries/member";

const COLUMNS = ["tradedOn", "pair", "direction", "entry", "stopLoss", "takeProfit", "riskPct", "outcome", "resultR", "setup", "emotion", "reason", "lessons"] as const;
function cell(v: unknown) {
  if (typeof v === "number") return String(v);
  // A leading quote stops spreadsheet apps from running text that looks like a formula.
  const s = String(v ?? "").replace(/^[=+\-@\t\r]/, "'$&");
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}
export async function GET() {
  const user = await currentUser();
  if (!user) return new Response("Log in to download your journal.", { status: 401 });
  const rows = await journalFor(user.id);
  const csv = [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(","))].join("\r\n");
  return new Response(`\ufeff${csv}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="tradelearn-journal.csv"', "Cache-Control": "private, no-store" } });
}
