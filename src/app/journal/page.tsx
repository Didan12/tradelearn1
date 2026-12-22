import { Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LineChart } from "@/components/line-chart";
import { Empty, PageHeader, Section } from "@/components/ui";
import { journalStats } from "@/lib/journal-stats";
import { rewardToRisk } from "@/lib/trading-math";
import { currentUser } from "@/server/auth";
import { journalFor } from "@/server/queries/member";

export const metadata: Metadata = { title: "Trading journal", description: "A private journal for your trades, with statistics that help you review your own decisions." };
const f = (n: number | null, d = 1, suffix = "") => (n === null ? "–" : `${n.toFixed(d)}${suffix}`);
const signed = (n: number | null) => (n === null ? "–" : `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(2)}R`);

export default async function Journal() {
  const user = await currentUser();
  if (!user) return (
    <div className="wrap">
      <PageHeader title="Trading journal" lead="Write down each trade, why you took it and how you felt. Over time, your own notes become the most useful lesson you have." actions={<><Link href="/register?next=/journal" className="btn btn-primary">Create a free account</Link><Link href="/login?next=/journal" className="btn btn-plain">Log in</Link></>} />
      <div className="grid gap-8 border-t pt-8 md:grid-cols-3">{[["Private by default", "Only you can open your entries and screenshots. There is no sharing option to switch on by accident."], ["More than numbers", "Record your reason, your emotional state and what you learned next to the entry, stop and target."], ["Statistics that help", "See your average risk, planned reward to risk, most traded pairs and results for each setup."]].map(([a, b]) => <div key={a}><h2 className="text-lg">{a}</h2><p className="mt-2 text-soft">{b}</p></div>)}</div>
      <p className="mt-10 text-soft">New to journaling? Start with the lesson <Link href="/learn/trading-journal" className="link">Keeping a Trading Journal</Link>.</p>
    </div>
  );
  const entries = await journalFor(user.id);
  const s = journalStats(entries);
  return (
    <div className="wrap">
      <PageHeader title="Trading journal" lead={<span className="inline-flex items-center gap-2"><Lock size={16} aria-hidden /> Private. Only you can see this page.</span>} actions={<>{entries.length > 0 && <a href="/journal/export" className="btn btn-plain" download>Download CSV</a>}<Link href="/journal/new" className="btn btn-primary">Add a trade</Link></>} />
      {!entries.length ? <Empty action={<Link href="/journal/new" className="btn btn-primary">Add your first trade</Link>}>Your journal is empty. Demo trades count: the habit is what matters at the start.</Empty> : (
        <>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[10px] border bg-line md:grid-cols-3 lg:grid-cols-6">
            {([["Trades", String(s.total), s.open ? `${s.open} still open` : "all closed"], ["Win rate", f(s.winRate, 0, "%"), s.breakeven ? `${s.breakeven} breakeven left out` : "of closed trades"], ["Wins / losses", `${s.wins} / ${s.losses}`, s.losses ? `ratio ${(s.wins / s.losses).toFixed(2)}` : "no losses yet"], ["Average risk", f(s.averageRisk, 2, "%"), "per trade"], ["Reward to risk", s.averageRewardToRisk === null ? "–" : `${s.averageRewardToRisk.toFixed(2)} : 1`, "average planned"], ["Net result", signed(s.netR), "sum of closed trades"]] as const).map(([k, v, sub]) => (
              <div key={k} className="bg-panel px-5 py-4"><dt className="text-sm text-dim">{k}</dt><dd className="mt-1 text-2xl font-semibold">{v}</dd><dd className="text-[13px] text-dim">{sub}</dd></div>
            ))}
          </dl>
          {s.wins + s.losses > 0 && s.wins + s.losses < 30 && <p className="mt-4 text-[15px] text-soft">You have {s.wins + s.losses} decided {s.wins + s.losses === 1 ? "trade" : "trades"}. With fewer than about 30, these figures mostly reflect chance.</p>}
          {s.averageRisk !== null && s.averageRisk > 2 && <p className="mt-2 text-[15px] text-accent">Your average risk is above 2% per trade. <Link href="/learn/risk-management" className="link">Review the risk lesson</Link>.</p>}
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            {s.cumulativeR.length > 1 && <Section title="Running total, in R"><div className="panel p-5"><LineChart label={`Running total of closed trades, ending at ${signed(s.netR)}`} xLabels={s.cumulativeR.map((c) => c.date)} series={[{ name: "Total", color: "var(--color-up)", values: s.cumulativeR.map((c) => c.total) }]} /></div></Section>}
            <Section title="Most traded pairs"><div className="panel grid gap-3 p-5">{s.pairs.slice(0, 6).map((p) => <div key={p.pair} className="num grid grid-cols-[5.5rem_1fr] items-center gap-3 text-[15px]"><span>{p.pair}</span><span className="flex items-center gap-2"><span className="h-4 rounded-r bg-up" style={{ width: `${(85 * p.count) / s.pairs[0]!.count}%` }} />{p.count}</span></div>)}</div></Section>
            {s.setups.length > 0 && <Section title="Performance by setup" className="lg:col-span-2"><div className="panel overflow-x-auto"><table className="num w-full min-w-[30rem] text-left text-[15px]"><thead className="text-sm text-dim"><tr>{["Setup", "Closed trades", "Wins", "Average result"].map((h, i) => <th key={h} className={`border-b px-5 py-3 font-medium ${i ? "text-right" : ""}`}>{h}</th>)}</tr></thead><tbody>{s.setups.map((x) => <tr key={x.setup} className="border-b last:border-0"><td className="px-5 py-3">{x.setup}</td><td className="px-5 text-right">{x.trades}</td><td className="px-5 text-right">{x.wins}</td><td className="px-5 text-right font-semibold">{signed(x.averageR)}</td></tr>)}</tbody></table></div></Section>}
          </div>
          <Section title="Entries" className="mt-12"><ul className="border-t">{entries.map((e) => (
            <li key={e.id} className="border-b"><Link href={`/journal/${e.id}`} className="num group grid grid-cols-[1fr_auto] gap-x-6 gap-y-1 py-4 md:grid-cols-[7rem_10rem_1fr_7rem_6rem]">
              <span className="text-dim max-md:order-3">{e.tradedOn}</span><span className="font-semibold group-hover:underline">{e.pair} <span className="font-normal text-soft">{e.direction}</span></span>
              <span className="truncate text-soft max-md:order-4 max-md:col-span-2">{e.setup || e.reason}</span><span className="text-soft max-md:hidden">{rewardToRisk(e) === null ? "No target" : `Plan ${rewardToRisk(e)!.toFixed(1)}:1`}</span>
              <span className={`text-right font-semibold ${e.outcome === "win" ? "text-up-text" : e.outcome === "loss" ? "text-down-text" : "text-soft"}`}>{e.outcome === "open" ? "Open" : e.outcome === "breakeven" ? "Even" : signed(e.resultR)}</span>
            </Link></li>))}</ul></Section>
        </>
      )}
    </div>
  );
}
