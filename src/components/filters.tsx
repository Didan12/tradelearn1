"use client";
import { useRouter } from "next/navigation";
import { useRef, useTransition } from "react";

export type Filter = { name: string; label: string; options: readonly (string | { value: string; label: string })[] };

/** Filters live in the URL, so results can be shared and the back button works. */
export function Filters({ path, filters, values, search }: { path: string; filters: Filter[]; values: Record<string, string | undefined>; search?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const apply = () => {
    const query = new URLSearchParams();
    for (const [k, v] of new FormData(form.current!)) if (typeof v === "string" && v.trim()) query.set(k, v.trim());
    start(() => router.push(query.size ? `${path}?${query}` : path, { scroll: false }));
  };
  const active = Object.values(values).some(Boolean);
  return (
    <form ref={form} action={path} role="search" onSubmit={(e) => { e.preventDefault(); apply(); }} className="mb-8" key={JSON.stringify(values)}>
      <div className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap sm:items-end">
        {search && <div className="col-span-2 min-w-56 grow"><label className="mb-1 block text-sm text-soft" htmlFor="filter-q">{search}</label><input id="filter-q" type="search" name="q" defaultValue={values.q} className="field" /></div>}
        {filters.map((f) => (
          <div key={f.name} className="min-w-0 sm:min-w-36">
            <label className="mb-1 block text-sm text-soft" htmlFor={`filter-${f.name}`}>{f.label}</label>
            <select id={`filter-${f.name}`} name={f.name} defaultValue={values[f.name] ?? ""} onChange={apply} className="field">
              <option value="">Any</option>
              {f.options.map((o) => typeof o === "string" ? <option key={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
        ))}
        {search && <button className="btn btn-plain">{pending ? "Searching…" : "Search"}</button>}
        {active && <button type="button" className="btn" onClick={() => start(() => router.push(path, { scroll: false }))}>Clear</button>}
      </div>
    </form>
  );
}
