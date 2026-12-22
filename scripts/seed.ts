/**
 * Example traders and posts so a fresh install isn't empty. Every account is flagged `isSample`,
 * is labelled as sample content in the UI and has an unusable password. Safe to run repeatedly.
 * Remove everything with: npm run db:seed -- --remove
 */
import { eq } from "drizzle-orm";
import { db, tables as t } from "../src/db";

await db.delete(t.users).where(eq(t.users.isSample, true));
if (process.argv.includes("--remove")) {
  console.log("Sample content removed.");
  process.exit(0);
}

type P = { kind: "analysis" | "education" | "discussion"; title: string; body: string; hoursAgo: number; chartSeed?: number;
  pair?: string; timeframe?: string; bias?: "bullish" | "bearish" | "neutral"; support?: string; resistance?: string; entryIdea?: string; invalidation?: string };
type T = { username: string; country: string; experience: "intermediate" | "advanced"; years: number; style: string; markets: string[]; timeframes: string[];
  verified?: true; bio: string; methodology: string; watchlist: string[]; posts: P[] };

const traders: T[] = [
  { username: "amara_fx", country: "KE", experience: "advanced", years: 9, style: "Swing trading", markets: ["Major pairs", "Gold & metals"], timeframes: ["H4", "D1"], verified: true,
    bio: "I trade two or three times a week and spend the rest of the time on review. I write mostly about structure and about deciding where an idea is wrong.",
    methodology: "Daily structure first, then H4 zones. I write the invalidation level before I look for an entry. If I can't name it in one sentence, I move on.", watchlist: ["EUR/USD", "GBP/USD", "XAU/USD"],
    posts: [
      { kind: "analysis", title: "EUR/USD: higher lows on H4, but resistance is close", pair: "EUR/USD", timeframe: "H4", bias: "bullish", support: "1.0790–1.0805", resistance: "1.0880–1.0900", invalidation: "An H4 close below 1.0790 breaks the sequence of higher lows.", hoursAgo: 5, chartSeed: 7,
        body: "Structure on H4 has made three higher lows in a row, so my bias is up while that holds.\n\nWhat stops me from being more confident is location. Price is already most of the way to the daily resistance zone, so the reward is small compared with the distance to a sensible stop.\n\nI'd rather see a pullback towards support and a reaction there. If price goes straight to resistance without me, that's fine." },
      { kind: "education", title: "Write your invalidation before your entry", hoursAgo: 52,
        body: "Most of the reviews I do with newer traders come down to the same gap: they can explain why they entered, but not what would have changed their mind.\n\nTry this for your next ten demo trades. Before you look for an entry, finish the sentence “I'm wrong if…” with a price and a timeframe. Then measure the distance and work out your size from it.\n\nTwo things usually happen. You take fewer trades, because some ideas have no clear answer. And your stops land in places that make sense on the chart, not at a round number of pips." },
    ] },
  { username: "northsea_lars", country: "NO", experience: "advanced", years: 12, style: "Position trading", markets: ["Major pairs", "Minor pairs"], timeframes: ["D1", "W1"], verified: true,
    bio: "Former treasury analyst. Interested in how rate expectations feed into currencies over months, not minutes.",
    methodology: "I start with relative interest rate expectations, then use the weekly chart to find areas where a position makes sense. Small size, wide stops and few trades.", watchlist: ["EUR/USD", "USD/JPY", "EUR/GBP"],
    posts: [
      { kind: "analysis", title: "USD/JPY: stuck in a range until the rate outlook changes", pair: "USD/JPY", timeframe: "D1", bias: "neutral", support: "146.80–147.30", resistance: "151.40–151.90", invalidation: "A daily close outside either zone ends the range view.", hoursAgo: 20, chartSeed: 21,
        body: "Price has turned at both edges twice. I have no directional view in the middle of this range.\n\nThe pair is sensitive to the gap between US and Japanese rates, and neither side has given a new reason to move. Official comments about the yen are another risk: moves around those can be sudden, and stops may slip.\n\nI'm watching, not trading." },
      { kind: "education", title: "Why a currency can fall on a rate rise", hoursAgo: 96,
        body: "A rate rise is supposed to help a currency, so it's confusing when the opposite happens.\n\nThe key is what was expected. If everyone already believed the rise was coming, it was priced in days or weeks earlier. On the day, traders listen to what comes next. If the statement hints that this was the last one, expectations for future rates drop, and the currency can fall with them.\n\nWhen you read a calendar, look at the forecast column first. The headline number means very little without it." },
    ] },
  { username: "priya_charts", country: "IN", experience: "intermediate", years: 4, style: "Day trading", markets: ["Major pairs", "Minor pairs"], timeframes: ["M15", "H1", "H4"],
    bio: "Learning in public. I post the ideas that fail as well as the ones that work, and I keep a weekly review thread.",
    methodology: "H4 for direction and H1 for zones. I trade the London morning only and stop after two losses.", watchlist: ["GBP/USD", "EUR/JPY", "GBP/JPY"],
    posts: [
      { kind: "analysis", title: "GBP/USD: lower highs on H1 going into London", pair: "GBP/USD", timeframe: "H1", bias: "bearish", support: "1.2640", resistance: "1.2725–1.2740", entryIdea: "If price returns to 1.2725–1.2740 and an H1 candle closes back below it, I'd consider a short on demo. No entry otherwise.", invalidation: "H1 close above 1.2745.", hoursAgo: 9, chartSeed: 33,
        body: "Two lower highs and one lower low so far, so I'm leaning down on H1. H4 is still sideways, which lowers my confidence.\n\nUK data is due in the morning. I won't have a position open when it comes out.\n\nPlease challenge the resistance zone. I'm not sure I've drawn it wide enough." },
      { kind: "discussion", title: "What does your weekly review look like?", hoursAgo: 30,
        body: "Mine takes about 30 minutes on Sunday. I sort trades into “followed plan” and “didn't”, then read my notes on how I felt for the second group.\n\nThis week it was impatience, twice, both on a Friday afternoon. So the change for next week is no Friday afternoon trades.\n\nWhat do you look at, and how do you stop the review turning into a search for a new strategy?" },
    ] },
  { username: "marco_risk", country: "BR", experience: "advanced", years: 7, style: "Day trading", markets: ["Major pairs", "Indices"], timeframes: ["M30", "H1"],
    bio: "I care more about position size than entries. Happy to go through sizing sums with anyone who's stuck.",
    methodology: "Fixed fractional risk with a hard daily limit. Session highs and lows give me context.", watchlist: ["EUR/USD", "USD/CAD"],
    posts: [
      { kind: "education", title: "A wider stop doesn't have to mean more risk", hoursAgo: 14,
        body: "This one trips up almost everyone at the start.\n\nSay you risk $20 per trade. With a 20-pip stop on EUR/USD, that's 0.10 lots. With a 40-pip stop, it's 0.05 lots. In both cases, being wrong costs $20.\n\nSo when the chart says the stop needs to be further away, let it be further away and cut the size. Squeezing the stop to keep a bigger position is how people get taken out of ideas that were right.\n\nIf the size comes out smaller than your broker allows, the trade is too big for the account. Skip it." },
    ] },
  { username: "sofia_macro", country: "ES", experience: "intermediate", years: 5, style: "Swing trading", markets: ["Major pairs", "Gold & metals"], timeframes: ["H4", "D1"],
    bio: "Economics graduate who came to charts late. I try to explain data releases in plain language.",
    methodology: "I list the week's main releases, note what the market expects and only look for charts afterwards.", watchlist: ["XAU/USD", "EUR/USD"],
    posts: [
      { kind: "analysis", title: "XAU/USD: pullback into an old breakout area", pair: "XAU/USD", timeframe: "D1", bias: "bullish", support: "2,285–2,300", resistance: "2,360", invalidation: "A daily close below 2,280.", hoursAgo: 28, chartSeed: 45,
        body: "Gold broke above this area and has now come back to it. If old resistance turns into support, I'd expect the daily candles to start closing in the upper half of their range.\n\nIf they don't, the breakout was probably false, and I have no reason to stay interested.\n\nGold can move far more in a day than a major currency pair. A normal forex lot size is not appropriate here." },
    ] },
  { username: "kenji_notes", country: "JP", experience: "intermediate", years: 3, style: "Scalping", markets: ["Major pairs", "Minor pairs"], timeframes: ["M5", "M15"],
    bio: "Trading the Tokyo morning before work. Still on a small account by choice.",
    methodology: "Asian range highs and lows, one pair and one setup. I track the spread cost of every trade.", watchlist: ["USD/JPY", "AUD/JPY"],
    posts: [
      { kind: "discussion", title: "I added up my spread costs for a month", hoursAgo: 70,
        body: "I took 112 demo trades last month on M5. The spread averaged a little over 1 pip each time, so I paid around 120 pips before a single idea had to be right.\n\nI cut the number of trades in half this month and kept only the setup I had tested. I'm not saying it will work out, but the hurdle is a lot lower now.\n\nHas anyone else worked this out for themselves?" },
    ] },
];

const comments: [string, string, string][] = [
  ["EUR/USD: higher lows on H4", "priya_charts", "Agree on location. I nearly bought this yesterday, then saw I'd be risking 40 pips to make 30."],
  ["EUR/USD: higher lows on H4", "northsea_lars", "I'd also note the ECB speakers later this week. Expectations could shift before price gets back to your zone."],
  ["GBP/USD: lower highs", "amara_fx", "I'd extend the zone up to include the wicks on the left. It pushes your invalidation higher, so the size has to come down."],
  ["GBP/USD: lower highs", "marco_risk", "Good call on staying flat for the data."],
  ["A wider stop", "kenji_notes", "The last line took me a year to accept."],
  ["A wider stop", "sofia_macro", "Could you do the same example for gold? The pip value catches people out."],
  ["What does your weekly review", "marco_risk", "I only allow one change per week, written on paper. If I want a second change, it has to wait."],
  ["Write your invalidation", "priya_charts", "Tried this for a week. Took four trades instead of eleven."],
  ["I added up my spread", "amara_fx", "Everyone on low timeframes should do this sum. Thanks for sharing it."],
  ["USD/JPY: stuck", "kenji_notes", "Seeing the same thing from the Tokyo side. Very little follow-through this week."],
];

const now = Date.now();
const at = (hours: number) => new Date(now - hours * 3_600_000);
const userId = new Map<string, string>();
const postIds: { title: string; id: string; hoursAgo: number; author: string }[] = [];

for (const [i, x] of traders.entries()) {
  const [u] = await db.insert(t.users).values({
    email: `${x.username}@sample.invalid`, username: x.username, passwordHash: "disabled", country: x.country,
    experience: x.experience, isSample: true, watchlistPublic: true, createdAt: at(2000 - i * 100),
  }).returning({ id: t.users.id });
  userId.set(x.username, u!.id);
  await db.insert(t.traderProfiles).values({
    userId: u!.id, bio: x.bio, methodology: x.methodology, yearsTrading: x.years, style: x.style,
    markets: x.markets, timeframes: x.timeframes, verification: x.verified ? "verified" : "none",
  });
  await db.insert(t.watchlistItems).values(x.watchlist.map((symbol) => ({ userId: u!.id, symbol })));
  for (const { hoursAgo, ...p } of x.posts) {
    const [row] = await db.insert(t.posts).values({ ...p, authorId: u!.id, createdAt: at(hoursAgo) }).returning({ id: t.posts.id });
    postIds.push({ title: p.title, id: row!.id, hoursAgo, author: x.username });
  }
}
for (const [i, [title, author, body]] of comments.entries()) {
  const post = postIds.find((p) => p.title.startsWith(title));
  if (!post) throw new Error(`No sample post starts with "${title}"`);
  await db.insert(t.comments).values({ postId: post.id, authorId: userId.get(author)!, body, createdAt: at(post.hoursAgo * (0.8 - i * 0.03)) });
}
const names = [...userId.keys()];
for (const [i, p] of postIds.entries())
  for (const [j, n] of names.entries())
    if (n !== p.author && (i * 3 + j) % 4 !== 0) await db.insert(t.likes).values({ userId: userId.get(n)!, postId: p.id });
for (const [i, a] of names.entries())
  for (const [j, b] of names.entries())
    if (a !== b && (i + 2 * j) % 3 !== 0) await db.insert(t.follows).values({ followerId: userId.get(a)!, traderId: userId.get(b)! });

console.log(`Added ${traders.length} sample traders and ${postIds.length} sample posts.`);
