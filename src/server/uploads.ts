import "server-only";
import { and, eq } from "drizzle-orm";
import { db, tables } from "@/db";

/**
 * Image storage. Files live in the database so that private journal screenshots share the same
 * access rules and backups as the entries. To move to object storage, change this file and
 * app/media/[id]/route.ts only.
 */
const MAX_BYTES = 3 * 1024 * 1024;

function sniff(b: Buffer) {
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "image/webp";
  return null;
}

export type UploadResult = { id: string | null; error?: undefined } | { id?: undefined; error: string };

export async function saveImage(value: FormDataEntryValue | null, ownerId: string, visibility: "public" | "private"): Promise<UploadResult> {
  if (!(value instanceof File) || value.size === 0) return { id: null };
  if (value.size > MAX_BYTES) return { error: "That image is larger than 3 MB. Please choose a smaller one." };
  const data = Buffer.from(await value.arrayBuffer());
  const mime = sniff(data);
  if (!mime) return { error: "Please upload a PNG, JPEG or WebP image." };
  const [row] = await db.insert(tables.uploads).values({ ownerId, visibility, mime, data }).returning({ id: tables.uploads.id });
  return { id: row!.id };
}

export async function deleteImage(id: string | null, ownerId: string) {
  if (id) await db.delete(tables.uploads).where(and(eq(tables.uploads.id, id), eq(tables.uploads.ownerId, ownerId)));
}
