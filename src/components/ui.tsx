import { BadgeCheck, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { BIAS_LABEL } from "@/lib/options";

export function PageHeader({ title, lead, actions }: { title: string; lead?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 pb-8 pt-10 sm:pt-14 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-3xl sm:text-[2.6rem]">{title}</h1>
        {lead && <p className="mt-3 max-w-[62ch] text-[1.0625rem] text-soft">{lead}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Section({ title, action, children, className = "" }: { title: string; action?: { href: string; label: string }; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-xl">{title}</h2>
        {action && <Link href={action.href} className="link shrink-0 text-[15px]">{action.label}</Link>}
      </div>
      {children}
    </section>
  );
}

export const Empty = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="rounded-[10px] border border-dashed border-edge/60 px-6 py-10 text-center text-soft">
    <p className="mx-auto max-w-[50ch]">{children}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export function Avatar({ user, size = 40 }: { user: { username: string; avatarId: string | null }; size?: number }) {
  const style = { width: size, height: size };
  if (user.avatarId)
    // eslint-disable-next-line @next/next/no-img-element -- access-controlled route, not optimisable
    return <img src={`/media/${user.avatarId}`} alt="" style={style} className="shrink-0 rounded-full object-cover" />;
  const hue = [...user.username].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <span aria-hidden style={{ ...style, fontSize: size * 0.38, background: `oklch(0.36 0.05 ${hue})` }}
      className="grid shrink-0 place-items-center rounded-full font-semibold uppercase">
      {user.username.slice(0, 2)}
    </span>
  );
}

/** Verified and community traders always differ by icon and words, never by colour alone. */
export function TraderBadge({ verification }: { verification: string | null }) {
  if (verification === null) return null;
  return verification === "verified" ? (
    <Link href="/guidelines#verification" title="Identity and experience reviewed. Not a measure of profit." className="tag border-accent/60 text-accent hover:bg-raised">
      <BadgeCheck size={14} aria-hidden /> Verified Trader
    </Link>
  ) : (
    <span className="tag"><Users size={13} aria-hidden /> Community Trader</span>
  );
}

export const SampleTag = () => <span className="tag border-dashed border-edge">Sample</span>;

export function BiasTag({ bias }: { bias: keyof typeof BIAS_LABEL }) {
  const mark = { bullish: "▲", bearish: "▼", neutral: "–" }[bias];
  const tone = { bullish: "text-up-text border-up/50", bearish: "text-down-text border-down/50", neutral: "" }[bias];
  return <span className={`tag ${tone}`}><span aria-hidden className="text-[10px]">{mark}</span> {BIAS_LABEL[bias]}</span>;
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
export function Time({ date }: { date: Date }) {
  const minutes = Math.round((date.getTime() - Date.now()) / 60_000);
  const text = minutes > -60 ? relative.format(minutes, "minute")
    : minutes > -1440 ? relative.format(Math.round(minutes / 60), "hour")
    : minutes > -20_160 ? relative.format(Math.round(minutes / 1440), "day")
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return <time dateTime={date.toISOString()} title={`${date.toISOString().slice(0, 16).replace("T", " ")} UTC`}>{text}</time>;
}

export function Progress({ value, label }: { value: number; label: string }) {
  return (
    <div role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="h-2 overflow-hidden rounded-full bg-line">
      <div className="h-full rounded-full bg-accent" style={{ width: `${value}%` }} />
    </div>
  );
}

export const Paragraphs = ({ text }: { text: string }) => (
  <div className="prose-tl">{text.split(/\n{2,}/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}</div>
);
