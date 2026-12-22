import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Checkbox, Form, Input, Select } from "@/components/form";
import { COUNTRIES, EXPERIENCE } from "@/lib/options";
import { type Search, pick } from "@/lib/params";
import { register } from "@/server/actions/account";
import { currentUser } from "@/server/auth";
export const metadata: Metadata = { title: "Create account" };
export default async function Register({ searchParams }: { searchParams: Search }) {
  if (await currentUser()) redirect("/dashboard");
  const { next } = await pick(searchParams, "next");
  return (
    <div className="wrap max-w-lg pt-14"><h1 className="text-3xl">Create your account</h1><p className="mb-8 mt-2 text-soft">It&apos;s free. Already have one? <Link href={`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">Log in</Link>.</p>
      <Form action={register} submit="Create account"><input type="hidden" name="next" value={next ?? ""} />
        <Input name="email" label="Email" type="email" autoComplete="email" hint="Used to log in. Never shown to others." />
        <Input name="username" label="Username" autoComplete="username" maxLength={20} hint="3 to 20 letters, numbers or underscores. Shown on anything you post." />
        <Input name="password" label="Password" type="password" autoComplete="new-password" hint="At least 10 characters. A few unrelated words work well." />
        <div className="grid gap-5 sm:grid-cols-2"><Select name="country" label="Country" placeholder="Choose" autoComplete="country" options={COUNTRIES.map((c) => ({ value: c.code, label: c.name }))} /><Select name="experience" label="Experience level" options={EXPERIENCE} /></div>
        <Checkbox name="risk">I&apos;m 18 or older. I understand that TradeLearn is for education, isn&apos;t financial advice, and that forex trading can lose me money.</Checkbox>
      </Form></div>
  );
}
