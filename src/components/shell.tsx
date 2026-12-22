import { Search } from "lucide-react";
import Link from "next/link";
import { DISCLAIMER } from "@/lib/options";
import { currentUser, isModerator } from "@/server/auth";
import { logout } from "@/server/actions/account";
import { MobileMenu, NavLinks } from "./nav-menu";
import { Avatar } from "./ui";

const NAV = [
  { href: "/", label: "Home" }, { href: "/learn", label: "Learn" }, { href: "/traders", label: "Traders" },
  { href: "/analysis", label: "Market Analysis" }, { href: "/videos", label: "Videos" }, { href: "/books", label: "Books" },
  { href: "/journal", label: "Trading Journal" }, { href: "/community", label: "Community" }, { href: "/about", label: "About" },
];

export const Logo = () => (
  <span className="flex items-center gap-2 text-lg font-bold tracking-tight">
    <svg viewBox="0 0 28 28" className="size-7" aria-hidden>
      <rect width="28" height="28" rx="6" fill="var(--color-accent)" />
      <path d="M6 19.5 11.5 13l4 3.5L22 9" fill="none" stroke="var(--color-accent-ink)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 23h16" stroke="var(--color-accent-ink)" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="2.5 3" />
    </svg>
    TradeLearn
  </span>
);

export async function Header() {
  const user = await currentUser();
  return (
    <header className="sticky top-0 z-30 border-b bg-board">
      <div className="wrap flex h-16 items-center gap-5">
        <Link href="/" aria-label="TradeLearn home"><Logo /></Link>
        <nav aria-label="Main" className="hidden grow items-center gap-4 nav:flex"><NavLinks items={NAV} /></nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/search" aria-label="Search" className="grid size-11 place-items-center rounded-lg hover:bg-raised"><Search size={20} aria-hidden /></Link>
          {user ? (
            <details className="group relative">
              <summary aria-label="Your account" className="flex size-11 list-none items-center justify-center rounded-full [&::-webkit-details-marker]:hidden"><Avatar user={user} size={36} /></summary>
              <div className="panel absolute right-0 mt-2 grid w-56 p-2 [&>a]:rounded-md [&>a]:px-3 [&>a]:py-2 [&>a:hover]:bg-raised">
                <p className="truncate border-b px-3 pb-2 pt-1 text-sm text-dim">Logged in as {user.username}</p>
                <Link href="/dashboard" className="mt-1">Dashboard</Link>
                <Link href="/journal">Trading journal</Link>
                <Link href="/settings">Settings and profile</Link>
                {isModerator(user) && <Link href="/moderation">Moderation</Link>}
                <form action={logout}><button className="w-full rounded-md px-3 py-2 text-left hover:bg-raised">Log out</button></form>
              </div>
            </details>
          ) : (
            <>
              <Link href="/login" className="hidden px-2 text-[14.5px] text-soft hover:text-chalk sm:block">Log in</Link>
              <Link href="/register" className="btn btn-plain btn-sm hidden min-[84rem]:inline-flex">Create Account</Link>
              <Link href="/learn" className="btn btn-primary btn-sm hidden min-[420px]:inline-flex">Start Learning</Link>
            </>
          )}
          <MobileMenu items={NAV} signedIn={!!user} />
        </div>
      </div>
    </header>
  );
}

const FOOTER: [string, [string, string][]][] = [
  ["Learn", [["/learn", "Free course"], ["/markets", "Market guides"], ["/videos", "Videos"], ["/books", "Books"]]],
  ["Community", [["/analysis", "Market analysis"], ["/community", "Discussions"], ["/traders", "Traders"], ["/guidelines", "Guidelines"]]],
  ["TradeLearn", [["/about", "About"], ["/risk", "Risk disclosure"], ["/privacy", "Privacy"], ["/register", "Create account"]]],
];

export function Footer() {
  return (
    <footer className="mt-20 border-t bg-panel">
      <div className="wrap grid gap-10 py-12 md:grid-cols-[1.4fr_2fr]">
        <div><Logo /><p className="mt-3 text-soft">Education before execution.</p></div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {FOOTER.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <p className="font-semibold">{title}</p>
              <ul className="mt-2">{links.map(([href, label]) => <li key={href}><Link href={href} className="inline-block py-1 text-[15px] text-soft hover:text-chalk hover:underline">{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t"><p className="wrap py-6 text-[15px] text-soft">{DISCLAIMER}</p></div>
    </footer>
  );
}
