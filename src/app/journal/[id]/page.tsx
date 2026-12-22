import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/confirm-button";
import { JournalForm } from "@/components/journal-form";
import { db, tables } from "@/db";
import { deleteEntry } from "@/server/actions/journal";
import { requireUser } from "@/server/auth";
export const metadata: Metadata = { title: "Journal entry" };
export default async function EntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/journal/${id}`);
  const t = tables.journalEntries;
  const [entry] = await db.select().from(t).where(and(eq(t.id, id), eq(t.userId, user.id)));
  if (!entry) notFound();
  return (
    <div className="wrap max-w-4xl pt-10 sm:pt-14">
      <p className="text-[15px] text-dim"><Link href="/journal" className="hover:text-chalk hover:underline">Trading journal</Link></p>
      <div className="mb-8 mt-2 flex flex-wrap items-center justify-between gap-4"><h1 className="num text-3xl">{entry.pair}, {entry.tradedOn}</h1><ConfirmButton action={deleteEntry.bind(null, entry.id)} question="Delete this journal entry?" label="Delete entry" /></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {entry.imageId && <img src={`/media/${entry.imageId}`} alt="Your chart screenshot for this trade" className="mb-8 w-full rounded-[10px] border" />}
      <JournalForm entry={entry} today="" />
    </div>
  );
}
