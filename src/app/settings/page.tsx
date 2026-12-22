import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { CheckGroup, Checkbox, Form, Input, Select, Textarea } from "@/components/form";
import { Avatar, PageHeader } from "@/components/ui";
import { db, tables } from "@/db";
import { COUNTRIES, EXPERIENCE, MARKETS, STYLES, TIMEFRAMES } from "@/lib/options";
import { changePassword, deleteAccount, requestVerification, saveTraderProfile, unpublishTraderProfile, updateAccount } from "@/server/actions/account";
import { requireUser } from "@/server/auth";
export const metadata: Metadata = { title: "Settings" };

const Block = ({ id, title, lead, children }: { id: string; title: string; lead: React.ReactNode; children: React.ReactNode }) => (
  <section id={id} className="grid gap-x-12 gap-y-6 border-t py-10 lg:grid-cols-[17rem_1fr]"><div><h2 className="text-xl">{title}</h2><div className="mt-2 text-[15px] text-soft">{lead}</div></div><div className="max-w-xl">{children}</div></section>
);
export default async function Settings() {
  const user = await requireUser("/settings");
  const [p] = await db.select().from(tables.traderProfiles).where(eq(tables.traderProfiles.userId, user.id));
  return (
    <div className="wrap">
      <PageHeader title="Settings" />
      <Block id="account" title="Account" lead={`Logged in as ${user.username} (${user.email}). Your email is never shown to others.`}>
        <Form action={updateAccount} submit="Save account">
          <div className="flex items-center gap-4"><Avatar user={user} size={64} /><Input type="file" name="avatar" label="Profile photo" optional accept="image/png,image/jpeg,image/webp" hint="PNG, JPEG or WebP, up to 3 MB." className="grow" /></div>
          <div className="grid gap-5 sm:grid-cols-2"><Select name="country" label="Country" options={COUNTRIES.map((c) => ({ value: c.code, label: c.name }))} defaultValue={user.country} /><Select name="experience" label="Experience level" options={EXPERIENCE} defaultValue={user.experience} /></div>
        </Form>
      </Block>
      <Block id="trader" title="Trader profile" lead={<><p>Publish a public page so others can follow you. New profiles appear as Community Trader.</p>{p && <p className="mt-3"><Link href={`/traders/${user.username}`} className="link">View your profile</Link></p>}</>}>
        <Form action={saveTraderProfile} submit={p ? "Save profile" : "Publish profile"}>
          <Textarea name="bio" label="Biography" maxLength={600} defaultValue={p?.bio} hint="Please don't include profit claims or contact details." />
          <Textarea name="methodology" label="Trading methodology" maxLength={1000} defaultValue={p?.methodology} />
          <div className="grid gap-5 sm:grid-cols-2"><Input name="yearsTrading" label="Years trading" type="number" min="0" max="60" defaultValue={p?.yearsTrading} /><Select name="style" label="Trading style" options={STYLES} defaultValue={p?.style} /></div>
          <CheckGroup name="markets[]" label="Markets traded" options={MARKETS} selected={p?.markets} /><CheckGroup name="timeframes[]" label="Preferred timeframes" options={TIMEFRAMES} selected={p?.timeframes} />
          <Checkbox name="watchlistPublic" defaultChecked={user.watchlistPublic}>Show my watchlist on my profile</Checkbox>
        </Form>
        {p && <div className="mt-6"><ConfirmButton action={unpublishTraderProfile} question="Unpublish your trader profile?" label="Unpublish profile" /></div>}
      </Block>
      {p && <Block id="verification" title="Verification" lead={<p>We review identity and stated experience. It is never a judgement on results. <Link href="/guidelines#verification" className="link">How it works</Link></p>}>
        {p.verification === "verified" ? <p>Your profile is verified.</p> : p.verification === "pending" ? <p>Your request is being reviewed by a moderator.</p> : <Form action={requestVerification} submit="Request verification"><Textarea name="note" label="How can we confirm who you are?" maxLength={1000} hint="Link to a professional profile or published work. Don't send identity documents, account statements or passwords." /></Form>}
      </Block>}
      <Block id="password" title="Password" lead="Changing it logs you out on other devices."><Form action={changePassword} submit="Change password" resetOnOk><Input name="currentPassword" label="Current password" type="password" autoComplete="current-password" /><Input name="password" label="New password" type="password" autoComplete="new-password" hint="At least 10 characters." /></Form></Block>
      <Block id="delete" title="Delete account" lead={<p>Removes your profile, posts, comments, journal and images for good. You can <a href="/journal/export" className="link">download your journal</a> first.</p>}><Form action={deleteAccount} submit="Delete my account" tone="plain"><Input name="currentPassword" label="Enter your password to confirm" type="password" autoComplete="current-password" /></Form></Block>
    </div>
  );
}
