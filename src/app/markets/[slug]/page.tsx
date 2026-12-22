import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SaveButton } from "@/components/toggles";
import { getArticle } from "@/content/articles";
import { currentUser } from "@/server/auth";
import { savedRefs } from "@/server/queries/community";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getArticle((await params).slug);
  return a ? { title: a.title, description: a.summary } : {};
}
export default async function ArticlePage({ params }: Props) {
  const a = getArticle((await params).slug);
  if (!a) notFound();
  const saved = await savedRefs((await currentUser())?.id, "article");
  return (
    <article className="wrap max-w-3xl pt-10 sm:pt-14">
      <p className="text-[15px] text-dim"><Link href="/markets" className="hover:text-chalk hover:underline">Market guides</Link></p>
      <h1 className="mt-2 text-3xl sm:text-[2.6rem]">{a.title}</h1>
      <p className="mt-4 text-lg text-soft">{a.summary}</p>
      <div className="mt-5"><SaveButton kind="article" id={a.slug} saved={saved.includes(a.slug)} label={a.title} /></div>
      {a.facts && <dl className="panel num mt-8 px-5 py-1">{a.facts.map(([k, v]) => <div key={k} className="grid gap-x-6 border-b py-3 last:border-0 sm:grid-cols-[12rem_1fr]"><dt className="font-semibold">{k}</dt><dd className="text-soft">{v}</dd></div>)}</dl>}
      {a.body.map((s) => <section key={s.heading} className="prose-tl mt-10"><h2 className="text-2xl">{s.heading}</h2>{s.text.map((p) => <p key={p}>{p}</p>)}</section>)}
      <nav aria-label="Related guides" className="mt-12 border-t pt-6"><h2 className="text-lg">Related guides</h2><ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2">{a.related.map((r) => <li key={r}><Link href={`/markets/${r}`} className="link">{getArticle(r)!.title}</Link></li>)}</ul></nav>
    </article>
  );
}
