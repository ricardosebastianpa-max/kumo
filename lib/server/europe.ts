import "server-only";
import { and, eq, isNull, like } from "drizzle-orm";
import { db } from "@/lib/db";
import * as s from "@/db/schema";
import { importSeedPack } from "@/lib/seed/import";
import { convertEurope, normName } from "@/lib/seed/adapters/europe";
import EU from "@/seed/europe/scholarships_europe.json";

/** Built-in pack: Europe scholarships are available in every workspace without a manual import. Idempotent. */
export async function ensureEurope(ws: string, userId: string) {
  const [has] = await db.select({ id: s.scholarship.id }).from(s.scholarship).where(and(eq(s.scholarship.workspaceId, ws), like(s.scholarship.slug, "eu-%"))).limit(1);
  if (has) return;
  const names = new Set((await db.select({ name: s.scholarship.name }).from(s.scholarship).where(and(eq(s.scholarship.workspaceId, ws), isNull(s.scholarship.deletedAt)))).map((x) => normName(x.name)));
  await importSeedPack(db, ws, convertEurope(EU, names), { actorId: userId });
}
