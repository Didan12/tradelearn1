import { describe, expect, it } from "vitest";
import { ARTICLES } from "@/content/articles";
import { LESSONS } from "@/content/course";
import { checkContent } from "@/lib/content-policy";

describe("content policy", () => {
  it.each([
    "Guaranteed profits every week!", "Join me, profits are guaranteed", "GUARANTEED 20% monthly returns", "This is a risk-free strategy",
    "You can't lose with this setup", "My 95% win rate system", "Accuracy of 98%", "Make 10% per week with my bot", "Earn up to 300% monthly",
    "Double your account in a month", "Join my VIP signals", "DM me for signals", "https://t.me/pips", "I will manage your account",
    "gu4ranteed pr0fits", "guaran\u200bteed profit", "No need to worry. Guaranteed profits.",
  ])("blocks: %s", (t) => expect(checkContent(t)).not.toBeNull());

  it.each([
    "There are no guaranteed profits in trading.", "Nobody can guarantee a profit.", "Beware of anyone who promises guaranteed returns.",
    "I risk at most 2% per day and stop there.", "My loss limit is 5% a week", "Never lose more than 1% on a trade", "The risk-free rate is the yield on government bonds",
    "My win rate was 45% last month", "I made four trades this week, about 1% risk each", "DM me if you find a typo", "Price retraced 100% of the move",
  ])("allows: %s", (t) => expect(checkContent(t)).toBeNull());

  it("accepts all of our own lessons and guides", () => {
    for (const l of LESSONS) for (const s of l.sections) expect([l.slug, checkContent(...s.body)]).toEqual([l.slug, null]);
    for (const a of ARTICLES) for (const s of a.body) expect([a.slug, checkContent(...s.text)]).toEqual([a.slug, null]);
  });
});
