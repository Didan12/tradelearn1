import type { Metadata } from "next";
import Link from "next/link";
import { PostCard } from "@/components/cards";
import { Filters } from "@/components/filters";
import { Empty, PageHeader } from "@/components/ui";
import { BIAS_LABEL, PAIRS, TIMEFRAMES } from "@/lib/options";
import { type Search, pick } from "@/lib/params";
import { currentUser } from "@/server/auth";
import { listPosts } from "@/server/queries/community";

export const metadata: Metadata = { title: "Market analysis", description: "Technical analysis shared by the TradeLearn community, with reasoning and invalidation levels." };
const SIZE = 12;

export default async function Analysis({ searchParams }: { searchParams: Search }) {
  const { before, ...values } = await pick(searchParams, "q", "pair", "timeframe", "bias", "from", "before");
  const user = await currentUser();
  const rows = await listPosts(user, { ...values, kinds: ["analysis"], before: Number(before) || undefined, followedBy: values.from === "following" ? (user?.id ?? "none") : undefined }, SIZE + 1);
  const posts = rows.slice(0, SIZE);
  const older = rows.length > SIZE ? new URLSearchParams({ ...values, before: String(posts.at(-1)!.post.createdAt.getTime()) }) : null;
  return (
    <div className="wrap">
      <PageHeader title="Market analysis" lead="Members share how they read a chart and what would prove them wrong. These are personal opinions for learning, not financial advice."
        actions={<Link href="/analysis/new" className="btn btn-primary">Share your analysis</Link>} />
      <Filters path="/analysis" values={values} search="Search analysis" filters={[
        { name: "pair", label: "Pair", options: PAIRS }, { name: "timeframe", label: "Timeframe", options: TIMEFRAMES },
        { name: "bias", label: "Bias", options: Object.entries(BIAS_LABEL).map(([value, label]) => ({ value, label })) },
        ...(user ? [{ name: "from", label: "From", options: [{ value: "following", label: "Traders I follow" }] }] : []),
      ]} />
      {posts.length ? <div className="grid gap-6 lg:grid-cols-2">{posts.map((p) => <PostCard key={p.post.id} item={p} />)}</div>
        : <Empty action={<Link href="/analysis" className="btn btn-plain">Clear filters</Link>}>No analysis matches these filters. Try a different pair or timeframe.</Empty>}
      {older && <div className="mt-8 text-center"><Link href={`/analysis?${older}`} className="btn btn-plain">Show older analysis</Link></div>}
    </div>
  );
}
