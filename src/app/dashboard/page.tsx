import type { Metadata } from "next";
import Link from "next/link";
import { PostCard } from "@/components/cards";
import { Avatar, Empty, PageHeader, Progress, Section } from "@/components/ui";
import { WatchlistEditor } from "@/components/watchlist";
import { ARTICLES } from "@/content/articles";
import { BOOKS } from "@/content/books";
import { LESSONS } from "@/content/course";
import { VIDEOS } from "@/content/videos";
import { journalStats } from "@/lib/journal-stats";
import { requireUser } from "@/server/auth";
import { followedTraders, listPosts, savedRefs, watchlistOf } from "@/server/queries/community";
import { journalFor, progressFor } from "@/server/queries/member";
export const metadata: Metadata = { title: "Dashboard" };

/** Lessons someone at this level most often benefits from once the next one in order is shown. */
const FOCUS = { beginner: ["pips-lots-leverage", "risk-management", "position-sizing"], intermediate: ["risk-management", "trading-plan", "backtesting"], advanced: ["trading-psychology", "backtesting", "building-consistency"] };

export default async function Dashboard() {
  const user = await requireUser("/dashboard");
  const [progress, journal, traders, videos, articles, books, savedPosts, watchlist] = await Promise.all([
    progressFor(user.id), journalFor(user.id), followedTraders(user.id), savedRefs(user.id, "video"), savedRefs(user.id, "article"), savedRefs(user.id, "book"), savedRefs(user.id, "post"), watchlistOf(user.id),
  ]);
  const [latest, saved] = await Promise.all([
    listPosts(user, { kinds: ["analysis"], followedBy: traders.length ? user.id : undefined }, 2), savedPosts.length ? listPosts(user, { ids: savedPosts }, 5) : [],
  ]);
  const s = journalStats(journal);
  const recommended = [...new Set([progress.next?.slug, ...FOCUS[user.experience]])].filter((x) => x && !progress.completed.has(x)).slice(0, 3).map((x) => LESSONS.find((l) => l.slug === x)!);
  const savedReading = [
    ...articles.flatMap((x) => { const a = ARTICLES.find((y) => y.slug === x); return a ? [{ href: `/markets/${a.slug}`, title: a.title, kind: "Guide" }] : []; }),
    ...saved.map((p) => ({ href: `/posts/${p.post.id}`, title: p.post.title, kind: "Post" })),
    ...books.flatMap((x) => { const b = BOOKS.find((y) => y.slug === x); return b ? [{ href: `/books#${b.slug}`, title: b.title, kind: "Book" }] : []; }),
  ];
  const savedVideos = videos.flatMap((id) => VIDEOS.find((v) => v.id === id) ?? []);
  const none = (text: string, href: string, label: string) => <p className="text-[15px] text-soft">{text} <Link href={href} className="link">{label}</Link></p>;
  return (
    <div className="wrap">
      <PageHeader title={`Welcome, ${user.username}`} />
      <section className="panel grid gap-6 p-6 md:grid-cols-[1fr_auto] md:items-center">
        <div><p className="num text-soft">{progress.done} of {progress.total} lessons complete</p><h2 className="mb-4 mt-1 text-2xl">{progress.next ? progress.next.title : "You've finished the course"}</h2><Progress value={progress.percent} label="Course progress" /></div>
        <Link href={progress.next ? `/learn/${progress.next.slug}` : "/learn/building-consistency"} className="btn btn-primary">{progress.done === 0 ? "Start the course" : progress.next ? "Continue" : "Review the last lesson"}</Link>
      </section>
      <div className="mt-12 grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid min-w-0 content-start gap-12">
          {recommended.length > 0 && <Section title="Recommended lessons" action={{ href: "/learn", label: "All lessons" }}><ul className="border-t">{recommended.map((l) => <li key={l.slug} className="border-b"><Link href={`/learn/${l.slug}`} className="group flex justify-between gap-4 py-3"><span><span className="font-semibold group-hover:underline">{l.title}</span><span className="block text-[15px] text-soft">{l.summary}</span></span><span className="num shrink-0 text-sm text-dim">{l.minutes} min</span></Link></li>)}</ul></Section>}
          <Section title={traders.length ? "Latest from traders you follow" : "Latest analysis"} action={{ href: traders.length ? "/analysis?from=following" : "/analysis", label: "See all" }}>
            {latest.length ? <div className="grid gap-5">{latest.map((p) => <PostCard key={p.post.id} item={p} chart={false} />)}</div> : <Empty>The traders you follow haven&apos;t posted analysis yet.</Empty>}
          </Section>
        </div>
        <aside className="grid content-start gap-10">
          <Section title="Trading journal" action={{ href: "/journal", label: "Open" }}>{journal.length ? <dl className="num grid grid-cols-3 gap-2 text-center">{[["Trades", s.total], ["Win rate", s.winRate === null ? "–" : `${s.winRate.toFixed(0)}%`], ["Avg risk", s.averageRisk === null ? "–" : `${s.averageRisk.toFixed(1)}%`]].map(([k, v]) => <div key={k} className="panel flex flex-col-reverse px-2 py-3"><dt className="text-[13px] text-dim">{k}</dt><dd className="text-xl font-semibold">{v}</dd></div>)}</dl> : none("No trades yet.", "/journal/new", "Add your first")}</Section>
          <Section title="Watchlist"><WatchlistEditor symbols={watchlist} /></Section>
          <Section title="Followed traders" action={{ href: "/traders", label: "Discover" }}>{traders.length ? <ul className="grid gap-3">{traders.slice(0, 8).map((t) => <li key={t.id}><Link href={`/traders/${t.username}`} className="flex items-center gap-3 hover:underline"><Avatar user={t} size={32} />{t.username}</Link></li>)}</ul> : none("You aren't following anyone.", "/traders", "Find traders")}</Section>
          <Section title="Saved videos">{savedVideos.length ? <ul className="grid gap-3">{savedVideos.slice(0, 6).map((v) => <li key={v.id}><Link href={`/videos/${v.id}`} className="leading-snug hover:underline">{v.title}</Link><p className="text-sm text-dim">{v.channel}</p></li>)}</ul> : none("Nothing saved yet.", "/videos", "Browse videos")}</Section>
          <Section title="Saved articles and posts">{savedReading.length ? <ul className="grid gap-3">{savedReading.slice(0, 10).map((r) => <li key={r.href}><Link href={r.href} className="leading-snug hover:underline">{r.title}</Link><p className="text-sm text-dim">{r.kind}</p></li>)}</ul> : none("Nothing saved yet.", "/markets", "Read a guide")}</Section>
        </aside>
      </div>
    </div>
  );
}
