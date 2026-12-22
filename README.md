# TradeLearn

**Education before execution.** A forex education site with a free 18-lesson course, market guides, a video hub, trader profiles, community analysis, moderation and a private trading journal.

## Run it

Needs Node 20.9 or later. No accounts or keys are required.

```bash
npm install
npm run db:setup     # creates ./data/tradelearn.db and adds labelled sample content
npm run dev          # http://localhost:3000
```

To reach the moderation desk, register on the site, then run `npm run make-admin -- your_username` and open `/moderation`.

| Command | What it does |
| --- | --- |
| `npm test` | Content policy, trading maths, journal statistics and content integrity |
| `npm run typecheck` / `npm run build` | Type check / production build |
| `npm run videos:check` | Confirms every video exists, can be embedded and credits the right channel |
| `npm run db:generate` | Creates a migration after editing `src/db/schema.ts` |
| `npm run db:seed -- --remove` | Deletes all sample traders and posts |

## Put it online

1. Create a libSQL database (Turso, or your own server). Set `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.
2. Set `SITE_URL` to the public address **before building**. It is used for links and the sitemap.
3. Run `npm run db:migrate`, then `npm run build` and `npm start`, or deploy to a Next.js host.

A single server with a persistent disk can keep using the SQLite file. Hosts without a persistent disk need step 1.
Sign-in limits use the `x-forwarded-for` header, so run the app behind a proxy that sets it.

### Before real members join

- **Email.** There is no email provider yet, so addresses aren't verified and forgotten passwords can't be reset.
- **Legal review.** The disclaimer, privacy and guideline pages are plain-language drafts. Rules on financial promotion vary by country.
- **Videos.** Existence, embedding and channel names are checked. Someone should watch each video before you recommend it.
- **Sample content.** Remove it with the command above.

## How it is organised

```
src/content/          Course, guides, videos and books, as typed data
src/lib/              Pure logic: content policy, trading maths, journal stats, market data interface
src/db/               Schema and connection (Drizzle ORM)
src/server/           Auth, uploads, rate limits; queries/ reads, actions/ writes
src/components/       Interface pieces; charts/ and lesson-visual.tsx draw the teaching diagrams
src/app/              Pages
```

Rules worth keeping:

- All writes go through `src/server/actions`. Each action checks who is asking, validates input and, for public text, calls `checkContent`.
- Journal queries always filter by the signed-in user. Screenshots are stored as `private` and served only to their owner.
- Rankings (`SCORE_WEIGHTS`) use teaching and engagement. Trading results must never be an input.
- Prices carry a `mode` of `live`, `delayed` or `sample`, which sets the label people see.

## Where future features fit

| Feature | Starting point |
| --- | --- |
| Real-time prices | Add a `MarketDataProvider` in `src/lib/market` and return it from `marketData()`. Needs a licensed feed |
| Economic calendar | Same provider pattern, new page under `/markets` |
| Advanced charting | Replace `CandleChart` where real data is shown |
| Premium courses, subscriptions, mentorship | An `entitlements` table keyed by user, checked in the lesson page and `submitQuiz` |
| Competitions, events, webinars | New tables that reference `users`. Judge competitions on process, not profit |
| AI explanations | A server action that receives the lesson text and refuses trade advice |
| Broker comparison | New content file. Disclose any commercial relationship |
| Mobile apps | Route handlers that call the existing `queries` and shared action logic |
| Languages | Move interface text to message files and add a locale to `src/content` |
