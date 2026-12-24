import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { eventReminders, events, teams } from "@/db/schema";
import { route } from "@/lib/api";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const rows = await db.select().from(events).orderBy(asc(events.startsAt));
  const ids = [...new Set(rows.flatMap((e) => e.teamIds))];
  const tm = ids.length ? await db.select({ id: teams.id, name: teams.name, countryCode: teams.countryCode }).from(teams).where(inArray(teams.id, ids)) : [];
  const map = new Map(tm.map((t) => [t.id, t]));
  const user = await getUser();
  const reminders = user ? await db.select().from(eventReminders).where(eq(eventReminders.userId, user.id)) : [];
  return {
    events: rows.map((e) => ({
      ...e,
      teamIds: undefined,
      teams: e.teamIds.map((id) => map.get(id)).filter(Boolean),
      reminder: reminders.find((r) => r.eventId === e.id)?.hours ?? null,
    })),
  };
});
