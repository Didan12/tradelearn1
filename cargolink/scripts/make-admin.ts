// Usage: npm run make-admin -- person@example.com   (needs DATABASE_URL, the Postgres connection string)
// Platform administrators are created only from the server side, never from the app.
import { execFileSync } from 'node:child_process'
import dotenv from 'dotenv'
dotenv.config({ path: ['.env.local', '.env'], quiet: true })
const email = process.argv[2]?.trim().toLowerCase()
const db = process.env.DATABASE_URL
if (!email || !db) { console.error('Usage: DATABASE_URL=postgres://… npm run make-admin -- person@example.com'); process.exit(1) }
const out = execFileSync('psql', [db, '-v', 'ON_ERROR_STOP=1', '-v', `email=${email}`, '-At'], {
  input: "insert into app.platform_admins select id from auth.users where lower(email) = :'email' on conflict do nothing; select count(*) from app.platform_admins a join auth.users u on u.id = a.user_id where lower(u.email) = :'email';",
}).toString()
if (out.trim().endsWith('1')) console.log(`${email} is a platform administrator.`)
else { console.error(`No account found for ${email}. Register in the app first.`); process.exit(1) }
