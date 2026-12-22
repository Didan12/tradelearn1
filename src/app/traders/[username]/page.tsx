import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostCard } from "@/components/cards";
import { ReportButton } from "@/components/report-button";
import { FollowButton } from "@/components/toggles";
import { Avatar, Empty, SampleTag, TraderBadge } from "@/components/ui";
import { EXPERIENCE, countryName } from "@/lib/options";
import { type Search, pick } from "@/lib/params";
import { currentUser } from "@/server/auth";
import { getTrader, isFollowing, listPosts, watchlistOf } from "@/server/queries/community";

type Props = { params: Promise<{ username: string }>; searchParams: Search };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = await getTrader((await params).username);
  return t ? { title: t.username, description: t.bio.slice(0, 160) } : {};
}
const TABS = [["", "All posts"], ["analysis", "Technical analysis"], ["education", "Educational posts"]] as const;

export default async function TraderPage({ params, searchParams }: Props) {
  const { username } = await params;
  const { show } = await pick(searchParams, "show");
  const [viewer, t] = await Promise.all([currentUser(), getTrader(username)]);
  if (!t) notFound();
  const [posts, watchlist, following] = await Promise.all([
    listPosts(viewer, { authorId: t.id, kinds: show === "analysis" || show === "education" ? [show] : undefined }, 40),
    t.watchlistPublic ? watchlistOf(t.id) : [], isFollowing(viewer?.id, t.id),
  ]);
  const facts: [string, string][] = [
    ["Country", countryName(t.country)], ["Experience", `${EXPERIENCE.find((e) => e.value === t.experience)!.label}, ${t.yearsTrading} ${t.yearsTrading === 1 ? "year" : "years"}`],
    ["Style", t.style], ["Markets", t.markets.join(", ")], ["Timeframes", t.timeframes.join(", ")],
  ];
  return (
    <div className="wrap pt-10 sm:pt-14">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-5">
        <Avatar user={t} size={88} />
        <div className="grow">
          <h1 className="text-3xl">{t.username}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2"><TraderBadge verification={t.verification} />{t.isSample && <SampleTag />}<span className="num text-[15px] text-soft">{t.followers} {t.followers === 1 ? "follower" : "followers"}</span></div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {viewer?.id === t.id ? <Link href="/settings#trader" className="btn btn-plain btn-sm">Edit profile</Link> : <><FollowButton traderId={t.id} username={t.username} following={following} /><ReportButton type="user" id={t.id} signedIn={!!viewer} /></>}
        </div>
      </div>
      {t.isSample && <p className="mt-6 rounded-[10px] border border-dashed border-edge px-5 py-3 text-[15px] text-soft">This is a sample profile that shows how trader pages work. It isn&apos;t a real person.</p>}
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <aside className="grid content-start gap-8">
          <section><h2 className="text-lg">About</h2><p className="mt-2 whitespace-pre-line text-soft [overflow-wrap:anywhere]">{t.bio}</p></section>
          <section><h2 className="text-lg">Approach</h2><p className="mt-2 whitespace-pre-line text-soft [overflow-wrap:anywhere]">{t.methodology}</p></section>
          <dl className="border-t text-[15px]">{facts.map(([k, v]) => <div key={k} className="grid grid-cols-[7rem_1fr] border-b py-2.5"><dt className="text-dim">{k}</dt><dd>{v}</dd></div>)}</dl>
          {watchlist.length > 0 && <section><h2 className="text-lg">Watchlist</h2><p className="num mt-2 flex flex-wrap gap-2">{watchlist.map((w) => <Link key={w} href={`/analysis?pair=${encodeURIComponent(w)}`} className="tag hover:border-edge">{w}</Link>)}</p></section>}
          <p className="text-sm text-dim">{t.verification === "verified" ? "Verified means a moderator reviewed this person's identity and stated experience. It does not mean they are profitable or that their analysis is correct." : "Community traders haven't been reviewed by TradeLearn. Their experience is self-reported."}</p>
        </aside>
        <section>
          <nav aria-label="Post type" className="mb-5 flex gap-5 overflow-x-auto border-b">{TABS.map(([v, label]) => <Link key={v} href={`/traders/${t.username}${v ? `?show=${v}` : ""}`} scroll={false} aria-current={(show ?? "") === v ? "page" : undefined} className="-mb-px whitespace-nowrap border-b-2 border-transparent pb-2.5 text-soft hover:text-chalk aria-[current]:border-accent aria-[current]:text-chalk">{label}</Link>)}</nav>
          {posts.length ? <div className="grid gap-6">{posts.map((p) => <PostCard key={p.post.id} item={p} />)}</div> : <Empty>{t.username} hasn&apos;t posted here yet.</Empty>}
        </section>
      </div>
    </div>
  );
}
