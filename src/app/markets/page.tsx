import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { ARTICLES } from "@/content/articles";

export const metadata: Metadata = { title: "Market guides", description: "Short guides to currency pairs, forex sessions, economic data and risk." };
const GROUPS = [["Pairs", "Currency pairs"], ["Sessions", "Trading sessions"], ["Economics", "What moves currencies"], ["Risk", "Staying safe"]] as const;

export default function Markets() {
  return (
    <div className="wrap">
      <PageHeader title="Market guides" lead="Short explanations of the pairs, sessions and economic events you'll hear about. Read them in any order." />
      <div className="grid gap-12">{GROUPS.map(([group, title]) => (
        <section key={group} className="grid gap-x-12 gap-y-4 lg:grid-cols-[17rem_1fr]"><h2 className="text-xl">{title}</h2>
          <ul className="border-t">{ARTICLES.filter((a) => a.group === group).map((a) => <li key={a.slug} className="border-b"><Link href={`/markets/${a.slug}`} className="group block py-4"><span className="font-semibold group-hover:underline">{a.title}</span><span className="mt-0.5 block text-[15px] text-soft">{a.summary}</span></Link></li>)}</ul>
        </section>))}</div>
    </div>
  );
}
