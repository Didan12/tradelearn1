import { X } from "lucide-react";
import Link from "next/link";
import { PAIRS } from "@/lib/options";
import { addToWatchlist, toggleWatch } from "@/server/actions/account";

export function WatchlistEditor({ symbols }: { symbols: string[] }) {
  const rest = PAIRS.filter((p) => !symbols.includes(p));
  return (
    <div>
      {symbols.length ? <ul className="num border-t">{symbols.map((s) => (
        <li key={s} className="flex items-center justify-between border-b py-1"><Link href={`/analysis?pair=${encodeURIComponent(s)}`} className="font-semibold hover:underline">{s}</Link>
          <form action={async () => { "use server"; await toggleWatch(s); }}><button aria-label={`Remove ${s}`} className="grid size-9 place-items-center rounded-lg text-dim hover:bg-raised hover:text-chalk"><X size={16} aria-hidden /></button></form></li>
      ))}</ul> : <p className="text-[15px] text-soft">Add pairs to jump straight to their analysis.</p>}
      {rest.length > 0 && <form action={addToWatchlist} className="mt-3 flex gap-2"><select name="symbol" aria-label="Pair to add" className="field">{rest.map((p) => <option key={p}>{p}</option>)}</select><button className="btn btn-plain">Add</button></form>}
    </div>
  );
}
