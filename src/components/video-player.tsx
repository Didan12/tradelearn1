"use client";
import { Play } from "lucide-react";
import { useState } from "react";

/** Loads YouTube's privacy-enhanced player only after a click. */
export function VideoPlayer({ id, title, channel, broker }: { id: string; title: string; channel: string; broker?: boolean }) {
  const [playing, setPlaying] = useState(false);
  return (
    <figure>
      <div className="relative aspect-video overflow-hidden rounded-[10px] border bg-raised">
        {playing ? (
          <iframe className="size-full" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 size-full" aria-label={`Play video: ${title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="size-full object-cover text-transparent" />
            <span className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-accent text-accent-ink transition-transform group-hover:scale-105"><Play size={28} className="ml-1" aria-hidden /></span>
          </button>
        )}
      </div>
      <figcaption className="mt-2 text-sm text-dim">
        “{title}” by {channel} on <a className="link" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer">YouTube</a>. An independent creator who doesn&apos;t endorse TradeLearn.
        {broker && " This channel belongs to a broker, which earns money when people trade."}
      </figcaption>
    </figure>
  );
}
