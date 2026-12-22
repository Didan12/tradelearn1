import type { Metadata } from "next";
import Link from "next/link";
import { TraderCard } from "@/components/cards";
import { Filters } from "@/components/filters";
import { Avatar, Empty, PageHeader, SampleTag } from "@/components/ui";
import { COUNTRIES, EXPERIENCE, MARKETS, STYLES, TIMEFRAMES } from "@/lib/options";
import { type Search, pick } from "@/lib/params";
import { SCORE_WEIGHTS as W, listTraders } from "@/server/queries/community";

export const metadata: Metadata = { title: "Discover traders", description: "Find traders by country, experience, market, style and timeframe." };

export default async function Traders({ searchParams }: { searchParams: Search }) {
  const values = await pick(searchParams, "q", "country", "experience", "market", "style", "timeframe", "verified");
  const [traders, everyone] = await Promise.all([listTraders(values), listTraders({}, 200)]);
  const countries = new Set(everyone.map((t) => t.country));
  return (
    <div className="wrap">
      <PageHeader title="Discover traders" lead="People who share their analysis and teach others. A badge shows whether we've reviewed someone's identity. It says nothing about their results."
        actions={<Link href="/settings#trader" className="btn btn-plain">Create a trader profile</Link>} />
      <Filters path="/traders" values={values} search="Search by name or approach" filters={[
        { name: "country", label: "Country", options: COUNTRIES.filter((c) => countries.has(c.code)).map((c) => ({ value: c.code, label: c.name })) },
        { name: "experience", label: "Experience", options: EXPERIENCE }, { name: "market", label: "Market", options: MARKETS },
        { name: "style", label: "Trading style", options: STYLES }, { name: "timeframe", label: "Timeframe", options: TIMEFRAMES },
        { name: "verified", label: "Status", options: [{ value: "verified", label: "Verified" }, { value: "community", label: "Community" }] },
      ]} />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        {traders.length ? <div className="grid content-start gap-5 sm:grid-cols-2">{traders.map((t) => <TraderCard key={t.id} trader={t} />)}</div>
          : <Empty action={<Link href="/traders" className="btn btn-plain">Clear filters</Link>}>No traders match these filters yet. Try removing one.</Empty>}
        <aside>
          <h2 className="text-xl">Top contributors</h2>
          <p className="mt-1 text-[15px] text-soft">Ranked by teaching and engagement. Trading results are never counted.</p>
          <ol className="mt-4 border-t">{everyone.filter((t) => t.score > 0).slice(0, 10).map((t, i) => (
            <li key={t.id} className="border-b"><Link href={`/traders/${t.username}`} className="flex items-center gap-3 py-2.5 hover:text-accent"><span className="num w-5 text-dim">{i + 1}</span><Avatar user={t} size={30} /><span className="min-w-0 grow truncate">{t.username}</span>{t.isSample && <SampleTag />}<span className="num font-semibold">{t.score}<span className="sr-only"> points</span></span></Link></li>
          ))}</ol>
          <details className="mt-4 text-[15px] text-soft"><summary className="font-medium text-chalk">How points are counted</summary>
            <ul className="mt-2 grid gap-1"><li>Educational post: {W.educationPost}</li><li>Market analysis: {W.analysisPost}</li><li>Comment received from others: {W.commentReceived}</li><li>Follower: {W.follower}</li><li>Like received from others: {W.likeReceived}</li></ul>
          </details>
        </aside>
      </div>
    </div>
  );
}
