import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Empty, PageHeader, Section, Time } from "@/components/ui";
import { REPORT_REASONS, countryName } from "@/lib/options";
import { moderate } from "@/server/actions/community";
import { currentUser, isModerator } from "@/server/auth";
import { openReports, pendingVerifications, recentActions, suspendedUsers } from "@/server/queries/moderation";
export const metadata: Metadata = { title: "Moderation", robots: { index: false } };

const Act = ({ action, type, id, label, primary }: { action: string; type: string; id: string; label: string; primary?: boolean }) => (
  <form action={moderate}><input type="hidden" name="action" value={action} /><input type="hidden" name="targetType" value={type} /><input type="hidden" name="targetId" value={id} /><button className={`btn btn-sm ${primary ? "btn-primary" : "btn-plain"}`}>{label}</button></form>
);
export default async function Moderation() {
  if (!isModerator(await currentUser())) notFound();
  const [groups, pending, suspended, log] = await Promise.all([openReports(), pendingVerifications(), suspendedUsers(), recentActions()]);
  return (
    <div className="wrap">
      <PageHeader title="Moderation" lead="Open reports, most reported first. Judge each one against the community guidelines, not whether the analysis turned out right." />
      <div className="grid gap-14">
        <Section title={`Open reports (${groups.length})`}>{groups.length ? <div className="grid gap-5">{groups.map((g) => (
          <article key={`${g.type}${g.id}`} className="panel p-5">
            {g.target ? <><p className="text-sm text-dim">{g.type} by {g.target.author}</p><h3 className="text-lg"><Link href={g.target.href} className="hover:underline">{g.target.title}</Link></h3><p className="mt-1 line-clamp-4 whitespace-pre-line text-[15px] text-soft">{g.target.body}</p></> : <p className="text-soft">This {g.type} has already been deleted.</p>}
            <ul className="mt-4 grid gap-1 border-t pt-3 text-[15px]">{g.reports.map((r) => <li key={r.id}><strong>{REPORT_REASONS.find((x) => x.value === r.reason)!.label}</strong>{r.details && <>: {r.details}</>} <span className="text-dim"><Time date={r.createdAt} /></span></li>)}</ul>
            <div className="mt-4 flex flex-wrap gap-2">{g.target && g.type !== "user" && <Act action="remove" type={g.type} id={g.id} label={`Remove ${g.type}`} primary />}{g.target && <Act action="suspend" type="user" id={g.target.authorId} label={`Suspend ${g.target.author}`} />}<Act action="dismiss" type={g.type} id={g.id} label="Dismiss report" /></div>
          </article>))}</div> : <Empty>No open reports.</Empty>}</Section>
        <Section title={`Verification requests (${pending.length})`}>{pending.length ? <div className="grid gap-5">{pending.map((v) => <article key={v.id} className="panel p-5"><h3 className="text-lg"><Link href={`/traders/${v.username}`} className="hover:underline">{v.username}</Link></h3><p className="text-sm text-dim">{countryName(v.country)}, {v.years} years trading</p><p className="mt-3 whitespace-pre-line text-soft">{v.note}</p><div className="mt-4 flex gap-2"><Act action="verify" type="user" id={v.id} label="Verify" primary /><Act action="decline" type="user" id={v.id} label="Decline" /></div></article>)}</div> : <Empty>No one is waiting for verification.</Empty>}</Section>
        {suspended.length > 0 && <Section title="Suspended accounts"><ul className="border-t">{suspended.map((u) => <li key={u.id} className="flex items-center justify-between border-b py-3">{u.username}<Act action="reinstate" type="user" id={u.id} label="Reinstate" /></li>)}</ul></Section>}
        {log.length > 0 && <Section title="Recent actions"><ul className="border-t text-[15px]">{log.map((l) => <li key={l.id} className="flex justify-between gap-4 border-b py-2"><span>{l.actor ?? "Former moderator"}: {l.action} {l.targetType}</span><span className="text-dim"><Time date={l.createdAt} /></span></li>)}</ul></Section>}
      </div>
    </div>
  );
}
