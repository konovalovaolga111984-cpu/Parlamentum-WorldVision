import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { eventReminders, events } from "@/db/schema";
import { ApiError, num, parse, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";

const schema = z.object({ hours: z.array(z.union([z.literal(48), z.literal(24), z.literal(1)])).max(3) });

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  const eventId = num(params.id);
  const { hours } = await parse(req, schema);
  const [e] = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
  if (!e) throw new ApiError(404, "Событие не найдено");
  if (!hours.length) {
    await db.delete(eventReminders).where(and(eq(eventReminders.userId, user.id), eq(eventReminders.eventId, eventId)));
    return { ok: true, hours: null };
  }
  await db
    .insert(eventReminders)
    .values({ userId: user.id, eventId, hours })
    .onConflictDoUpdate({ target: [eventReminders.userId, eventReminders.eventId], set: { hours, sent: [] } });
  return { ok: true, hours };
});
