import { eq } from "drizzle-orm";
import { db, tables } from "@/db";
import { currentUser } from "@/server/auth";

/** Private images (journal screenshots) are only ever served to their owner. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const [file] = await db.select().from(tables.uploads).where(eq(tables.uploads.id, (await params).id));
  const allowed = file && (file.visibility === "public" || (await currentUser())?.id === file.ownerId);
  if (!allowed) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.mime,
      "Cache-Control": file.visibility === "public" ? "public, max-age=3600" : "private, no-store",
      "Content-Disposition": "inline",
    },
  });
}
