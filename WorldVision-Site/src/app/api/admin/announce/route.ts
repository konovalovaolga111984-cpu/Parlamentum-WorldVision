import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, notifications, users } from "@/db/schema";
import { ApiError, parse, route } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { sendDiscord } from "@/lib/notify";

/** Анонс события: Discord webhook + внутренние уведомления всем реальным пользователям. */
export const POST = route(async (req) => {
  await requireRole(["admin"]);
  const b = await parse(req, z.object({ eventId: z.number().int(), message: z.string().max(300).optional() }));
  const [e] = await db.select().from(events).where(eq(events.id, b.eventId)).limit(1);
  if (!e) throw new ApiError(404, "Событие не найдено");
  const text = b.message || `Скоро: ${e.title} — ${e.startsAt.toISOString().slice(0, 16).replace("T", " ")} UTC`;
  const discord = await sendDiscord(`📣 **WorldVision**: ${text}`);
  const rows = await db.select({ id: users.id }).from(users).where(sql`${users.provider} <> 'seed'`);
  if (rows.length) await db.insert(notifications).values(rows.map((u) => ({ userId: u.id, title: `📣 ${e.title}`, body: text, link: "/schedule" })));
  return { ok: true, notified: rows.length, discord };
});
