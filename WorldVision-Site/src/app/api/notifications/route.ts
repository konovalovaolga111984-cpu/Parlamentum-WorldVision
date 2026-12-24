import { z } from "zod";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { parse, route } from "@/lib/api";
import { getUser, requireUser } from "@/lib/auth";
import { processReminders } from "@/lib/notify";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const u = await getUser();
  if (!u) return { items: [] };
  await processReminders(u.id);
  const items = await db.select().from(notifications).where(eq(notifications.userId, u.id)).orderBy(desc(notifications.createdAt)).limit(30);
  return { items };
});

export const POST = route(async (req) => {
  const u = await requireUser();
  await parse(req, z.object({ readAll: z.boolean() }));
  await db.update(notifications).set({ read: true }).where(eq(notifications.userId, u.id));
  return { ok: true };
});
