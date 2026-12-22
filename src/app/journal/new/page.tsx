import type { Metadata } from "next";
import { JournalForm } from "@/components/journal-form";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/server/auth";
export const metadata: Metadata = { title: "Add a trade" };
export default async function NewEntry() {
  await requireUser("/journal/new");
  return <div className="wrap max-w-4xl"><PageHeader title="Add a trade" lead="Best written before you know the result. You can come back and fill in the outcome." /><JournalForm today={new Date().toISOString().slice(0, 10)} /></div>;
}
