import { eq } from "drizzle-orm";
import { db, tables } from "../src/db";

const username = process.argv[2]?.toLowerCase();
if (!username) {
  console.error("Usage: npm run make-admin -- <username>");
  process.exit(1);
}
const changed = await db
  .update(tables.users)
  .set({ role: "admin" })
  .where(eq(tables.users.username, username))
  .returning({ username: tables.users.username });
if (!changed.length) {
  console.error(`No account called "${username}". Register it on the site first.`);
  process.exit(1);
}
console.log(`${username} is now an admin. The moderation desk is at /moderation.`);
