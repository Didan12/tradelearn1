import type { Metadata } from "next";
import Link from "next/link";
import { Filters } from "@/components/filters";
import { Empty, PageHeader } from "@/components/ui";
import { ARTICLES } from "@/content/articles";
import { BOOKS } from "@/content/books";
import { LESSONS } from "@/content/course";
import { VIDEOS } from "@/content/videos";
import { type Search, pick } from "@/lib/params";
import { listPosts, listTraders } from "@/server/queries/community";
export const metadata: Metadata = { title: "Search" };
type Hit = { href: string; title: string; sub: string };

export default async function SearchPage({ searchParams }: { searchParams: Search }) {
  const { q } = await pick(searchParams, "q");
  const words = q?.toLowerCase().split(/\s+/) ?? [];
  const has = (...parts: string[]) => { const text = parts.join(" ").toLowerCase(); return words.every((w) => text.includes(w)); };
  let groups: [string, Hit[]][] = [];
  if (q) {
    const [posts, traders] = await Promise.all([listPosts(null, { q }, 8), listTraders({ q }, 6)]);
    groups = ([
      ["Lessons", LESSONS.filter((l) => has(l.title, l.summary, ...l.concepts.flatMap((c) => [c.term, c.meaning]))).map((l) => ({ href: `/learn/${l.slug}`, title: l.title, sub: l.summary }))],
      ["Market guides", ARTICLES.filter((a) => has(a.title, a.summary, ...(a.facts ?? []).flat())).map((a) => ({ href: `/markets/${a.slug}`, title: a.title, sub: a.summary }))],
      ["Videos", VIDEOS.filter((v) => has(v.title, v.channel, v.category)).map((v) => ({ href: `/videos/${v.id}`, title: v.title, sub: v.channel }))],
      ["Posts", posts.map((p) => ({ href: `/posts/${p.post.id}`, title: p.post.title, sub: `By ${p.author.username}${p.author.isSample ? " (sample)" : ""}` }))],
      ["Traders", traders.map((t) => ({ href: `/traders/${t.username}`, title: t.username, sub: t.bio }))],
      ["Books", BOOKS.filter((b) => has(b.title, b.author, ...b.topics)).map((b) => ({ href: `/books#${b.slug}`, title: b.title, sub: b.author }))],
    ] as [string, Hit[]][]).filter(([, h]) => h.length);
  }
  return (
    <div className="wrap max-w-3xl"><PageHeader title="Search" /><Filters path="/search" values={{ q }} filters={[]} search="Lessons, guides, videos, posts, traders and books" />
      {!q && <p className="text-soft">Popular places to start: {["leverage", "stop loss", "inflation", "psychology"].map((w, i) => <span key={w}>{i > 0 && ", "}<Link href={`/search?q=${encodeURIComponent(w)}`} className="link">{w}</Link></span>)}.</p>}
      {q && !groups.length && <Empty>Nothing found for “{q}”. Check the spelling or try a single word.</Empty>}
      <div className="grid gap-10">{groups.map(([title, hits]) => <section key={title}><h2 className="text-xl">{title}</h2><ul className="mt-3 border-t">{hits.slice(0, 8).map((h) => <li key={h.href} className="border-b"><Link href={h.href} className="group block py-3"><span className="font-semibold group-hover:underline">{h.title}</span><span className="line-clamp-2 block text-[15px] text-soft">{h.sub}</span></Link></li>)}</ul></section>)}</div></div>
  );
}
