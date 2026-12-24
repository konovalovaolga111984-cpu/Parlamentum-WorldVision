import { asc, gt } from "drizzle-orm";
import { db } from "@/db";
import { events } from "@/db/schema";
import { ApiError, route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const key = process.env.BOT_API_KEY;
  if (key && req.headers.get("x-api-key") !== key) throw new ApiError(401, "Неверный API-ключ");
  const rows = await db.select().from(events).where(gt(events.startsAt, new Date())).orderBy(asc(events.startsAt)).limit(10);
  return { events: rows.map((e) => ({ id: e.id, type: e.type, title: e.title, startsAt: e.startsAt, streamUrl: e.streamUrl })) };
});
