import type { Metadata } from "next";
import Link from "next/link";
import { Filters } from "@/components/filters";
import { SaveButton } from "@/components/toggles";
import { Empty, PageHeader } from "@/components/ui";
import { BOOKS, BOOK_CATEGORIES } from "@/content/books";
import { getLesson } from "@/content/course";
import { type Search, pick } from "@/lib/params";
import { currentUser } from "@/server/auth";
import { savedRefs } from "@/server/queries/community";

export const metadata: Metadata = { title: "Book library", description: "Recommended trading books by topic and difficulty." };
export default async function Books({ searchParams }: { searchParams: Search }) {
  const values = await pick(searchParams, "q", "category", "level");
  const saved = await savedRefs((await currentUser())?.id, "book");
  const q = values.q?.toLowerCase();
  const list = BOOKS.filter((b) => (!q || `${b.title} ${b.author} ${b.topics.join(" ")}`.toLowerCase().includes(q)) && (!values.category || b.category === values.category) && (!values.level || b.level === values.level));
  return (
    <div className="wrap">
      <PageHeader title="Book library" lead="Well-known books worth your time, with our own notes on what each one is good for. We don't sell books or earn commission on them." />
      <Filters path="/books" values={values} search="Search titles, authors or topics" filters={[{ name: "category", label: "Category", options: BOOK_CATEGORIES }, { name: "level", label: "Difficulty", options: ["Beginner", "Intermediate", "Advanced"] }]} />
      {!list.length && <Empty action={<Link href="/books" className="btn btn-plain">Show all books</Link>}>No books match that search.</Empty>}
      <div className="grid gap-14">{BOOK_CATEGORIES.map((c) => {
        const books = list.filter((b) => b.category === c);
        return books.length > 0 && (
          <section key={c} className="grid gap-x-12 gap-y-4 lg:grid-cols-[17rem_1fr]"><h2 className="text-xl">{c}</h2>
            <ul className="border-t">{books.map((b) => (
              <li key={b.slug} id={b.slug} className="border-b py-6">
                <div className="flex items-start justify-between gap-4"><div><h3 className="text-lg italic">{b.title}</h3><p className="text-soft">{b.author}</p></div><div className="text-right"><SaveButton kind="book" id={b.slug} saved={saved.includes(b.slug)} label={b.title} /></div></div>
                <p className="mt-3 max-w-[66ch]">{b.description}</p>
                <div className="mt-3 flex flex-wrap gap-2"><span className="tag text-chalk">{b.level}</span>{b.topics.map((t) => <span key={t} className="tag">{t}</span>)}</div>
                <p className="mt-3 text-[15px] text-dim">Goes well with <Link href={`/learn/${b.lesson}`} className="link">{getLesson(b.lesson)!.title}</Link></p>
              </li>))}</ul></section>);
      })}</div>
    </div>
  );
}
