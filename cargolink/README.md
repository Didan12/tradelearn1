# CargoLink Uganda

A shared record of goods moving from factories in China to businesses in Uganda. Importers, suppliers, freight forwarders and clearing agents each sign in to their own company and see only what involves them.

React, TypeScript and Tailwind in the browser. Supabase for the database, sign-in and private files. This folder is self-contained and shares nothing with the app in the repository root.

## Run it on your computer

You need Node 20.19 or newer, Docker, and `psql` for the admin command.

```bash
cd cargolink
npm install
npm run db:start            # starts Supabase in Docker and applies the migrations
cp .env.example .env.local  # then fill it in, see below
npm run db:seed             # optional: fictional demo companies
npm run make-admin -- admin@cargolink.example
npm run dev                 # http://127.0.0.1:5173
```

`npx supabase status -o env` prints the values for `.env.local`: `API_URL` goes in `VITE_SUPABASE_URL`, `ANON_KEY` in `VITE_SUPABASE_ANON_KEY`, `SERVICE_ROLE_KEY` in `SUPABASE_SERVICE_ROLE_KEY` and `DB_URL` in `DATABASE_URL`.

Local emails, such as sign-up confirmations, arrive at http://127.0.0.1:54324.

### Demo accounts

All companies, people, payments and customs references are invented and labelled "Demo". Local password: `CargoDemo2026!`

| Email | Who |
|---|---|
| owner@nakawa.example | Importer in Kampala, owner |
| stores@nakawa.example | Same importer, staff |
| sales@liwan-lighting.example | Supplier in Guangzhou |
| sales@futian-home.example | Supplier in Yiwu |
| ops@pearlriver-freight.example | Freight forwarder |
| desk@kampala-clearing.example | Clearing agent |
| owner@mbarara-agro.example | A second importer, sharing one container |
| admin@cargolink.example | Platform administrator, after `make-admin` |

## Put it online

1. Create a project at supabase.com, then apply the database:
   `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push`.
2. In the Supabase dashboard under Authentication:
   - Keep **Confirm email** on. Invitations are matched by email address, so without it someone could register with another person's address and accept their invitation.
   - Set the Site URL to your web address, and add `https://your-address/**` to the redirect URLs.
   - Connect your own SMTP provider. The built-in sender is for testing only and allows a few emails an hour.
3. Host the web app on Vercel, or any static host that sends unknown paths to `index.html`. Root directory `cargolink`, build command `npm run build`, output `dist`. Set only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. **Never give the hosting site the service role key or the database address.**
4. Register in the app, then make yourself administrator from your computer:
   `DATABASE_URL="<connection string>" npm run make-admin -- you@example.com`
5. Turn on database backups before real money is recorded.

To load demo data on a hosted project, set `SEED_DEMO_PASSWORD` to a password of your own first. Use a separate project from the one with real customers.

## How it works

- **Separation between companies** is enforced by the database (row level security on every table and file), not by the screens. Forwarders never receive prices. Agents see goods values but not supplier payments.
- **Status and money change only through database functions** that check who is asking. A payment starts as "Awaiting confirmation", and only the *other* company can confirm it. Uploading a receipt changes nothing by itself.
- **Exchange rates** are copied onto each transaction when it is recorded. Later rate changes do not affect it.
- **Customs release** needs a declaration reference, a release reference and an uploaded release document. Paying taxes never triggers it. Nothing here claims approval by the Uganda Revenue Authority.
- **Change history** is written by the database and cannot be edited or deleted by users.
- **Landed cost** is calculated from stored purchases and expenses, and marked as an estimate until goods are delivered, clearance is complete and no expense is an estimate.

| Folder | Contents |
|---|---|
| `supabase/migrations` | Tables, access rules, functions |
| `src/pages`, `src/components`, `src/lib` | The web app |
| `src/i18n` | Chinese and Luganda. The English text is the key |
| `scripts` | Demo data, admin command, translation check |
| `tests` | Database tests run as real signed-in users |

## Checks

```bash
npm run typecheck
npm test            # needs the local Supabase running
npm run i18n:check  # fails if any Chinese text is missing
```

## Not included yet

- **Emails, SMS and WeChat messages.** Notifications appear in the app. Users can choose other channels, and those messages queue in `notification_outbox` for a sender you connect later. Invitations are sent by copying a link.
- **Live shipping line tracking.** Milestones are entered by hand. `tracking_events.source` already accepts `carrier` for a future feed.
- **Payments and billing.** The app records payments; it does not move money. Plan limits are enforced, but nobody is charged.
- **Automatic translation of messages.** People can add their own translation. The `machine` type exists and is labelled as machine translation wherever it appears.
- **Luganda review.** The Luganda text is a draft and needs a fluent speaker. Missing text shows in English.
