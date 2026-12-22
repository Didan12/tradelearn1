import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Form, Input } from "@/components/form";
import { type Search, pick } from "@/lib/params";
import { login } from "@/server/actions/account";
import { currentUser } from "@/server/auth";
export const metadata: Metadata = { title: "Log in" };
export default async function Login({ searchParams }: { searchParams: Search }) {
  if (await currentUser()) redirect("/dashboard");
  const { next } = await pick(searchParams, "next");
  return (
    <div className="wrap max-w-md pt-14"><h1 className="text-3xl">Log in</h1><p className="mb-8 mt-2 text-soft">New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="link">Create a free account</Link>.</p>
      <Form action={login} submit="Log in"><input type="hidden" name="next" value={next ?? ""} /><Input name="email" label="Email" type="email" autoComplete="email" /><Input name="password" label="Password" type="password" autoComplete="current-password" /></Form></div>
  );
}
