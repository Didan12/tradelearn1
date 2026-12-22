"use client";
import { Bookmark, Heart, UserPlus, UserCheck } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleFollow, toggleLike, toggleSave } from "@/server/actions/community";

function useToggle(initial: boolean, action: () => Promise<{ signIn?: true; error?: string }>) {
  const [on, setOn] = useState(initial);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  const router = useRouter();
  const path = usePathname();
  const toggle = () => {
    if (pending) return;
    const before = on;
    setOn(!before);
    setError(undefined);
    start(async () => {
      try {
        const result = await action();
        if (!result.signIn && !result.error) return;
        setOn(before);
        if (result.signIn) router.push(`/login?next=${encodeURIComponent(path)}`);
        else setError(result.error);
      } catch {
        setOn(before);
        setError("That didn't save. Check your connection and try again.");
      }
    });
  };
  return { on, toggle, error: error && <span role="alert" className="text-sm text-down-text">{error}</span> };
}

export function LikeButton({ postId, liked, count }: { postId: string; liked: boolean; count: number }) {
  const { on, toggle, error } = useToggle(liked, () => toggleLike(postId));
  const shown = count + Number(on) - Number(liked);
  return (
    <>
      <button type="button" className="btn btn-plain btn-sm" aria-pressed={on} onClick={toggle} aria-label={`Like, ${shown} so far`}>
        <Heart size={16} aria-hidden className={on ? "fill-accent text-accent" : ""} /> <span className="num">{shown}</span>
      </button>{error}
    </>
  );
}

export function SaveButton({ kind, id, saved, label = "" }: { kind: "post" | "video" | "article" | "book"; id: string; saved: boolean; label?: string }) {
  const { on, toggle, error } = useToggle(saved, () => toggleSave(kind, id));
  return (
    <>
      <button type="button" className="btn btn-plain btn-sm" aria-pressed={on} onClick={toggle} aria-label={`Save ${label || `this ${kind}`}`}>
        <Bookmark size={16} aria-hidden className={on ? "fill-accent text-accent" : ""} /> {on ? "Saved" : "Save"}
      </button>{error}
    </>
  );
}

export function FollowButton({ traderId, username, following }: { traderId: string; username: string; following: boolean }) {
  const { on, toggle, error } = useToggle(following, () => toggleFollow(traderId));
  return (
    <>
      <button type="button" className="btn btn-plain btn-sm" aria-pressed={on} onClick={toggle} aria-label={`Follow ${username}`}>
        {on ? <UserCheck size={16} aria-hidden /> : <UserPlus size={16} aria-hidden />} {on ? "Following" : "Follow"}
      </button>{error}
    </>
  );
}
