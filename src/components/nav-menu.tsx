"use client";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Item = { href: string; label: string };
const active = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));

export function NavLinks({ items }: { items: Item[] }) {
  const path = usePathname();
  return items.map((i) => (
    <Link key={i.href} href={i.href} aria-current={active(path, i.href) ? "page" : undefined}
      className="whitespace-nowrap border-b-2 border-transparent py-1 text-sm text-soft hover:text-chalk aria-[current]:border-accent aria-[current]:text-chalk">
      {i.label}
    </Link>
  ));
}

export function MobileMenu({ items, signedIn }: { items: Item[]; signedIn: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  useEffect(() => ref.current?.close(), [path]);
  return (
    <>
      <button type="button" aria-label="Open menu" onClick={() => ref.current?.showModal()} className="grid size-11 place-items-center rounded-lg hover:bg-raised nav:hidden"><Menu size={22} aria-hidden /></button>
      <dialog ref={ref} aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).closest("a")) ref.current?.close(); }}
        className="m-0 ml-auto h-dvh max-h-none w-[min(20rem,88vw)] max-w-none border-l bg-panel backdrop:bg-black/60">
        <div className="flex min-h-full flex-col p-5">
          <button type="button" aria-label="Close menu" onClick={() => ref.current?.close()} className="grid size-11 place-items-center self-end rounded-lg hover:bg-raised"><X size={22} aria-hidden /></button>
          <nav aria-label="Main" className="mt-2 grid">
            {items.map((i) => <Link key={i.href} href={i.href} aria-current={active(path, i.href) ? "page" : undefined} className="border-b py-3 text-lg aria-[current]:text-accent">{i.label}</Link>)}
          </nav>
          <div className="mt-6 grid gap-3">
            {signedIn ? <Link href="/dashboard" className="btn btn-primary">Dashboard</Link> : (
              <><Link href="/learn" className="btn btn-primary">Start Learning</Link><Link href="/register" className="btn btn-plain">Create Account</Link><Link href="/login" className="btn">Log in</Link></>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
