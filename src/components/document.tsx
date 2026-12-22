import type { ReactNode } from "react";
export const Document = ({ title, lead, sections }: { title: string; lead: ReactNode; sections: { id?: string; heading: string; body: ReactNode[] }[] }) => (
  <article className="wrap max-w-3xl pt-10 sm:pt-14"><h1 className="text-3xl sm:text-[2.6rem]">{title}</h1><p className="mt-4 text-lg text-soft">{lead}</p>
    {sections.map((s) => <section key={s.heading} id={s.id} className="prose-tl mt-10"><h2 className="text-2xl">{s.heading}</h2>{s.body.map((b, i) => <p key={i}>{b}</p>)}</section>)}</article>
);
