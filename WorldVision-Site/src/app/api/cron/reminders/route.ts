import { ApiError, route } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { processReminders } from "@/lib/notify";

/** Вызывается планировщиком (cron) каждые 10–15 минут: Authorization: Bearer $CRON_SECRET. */
export const POST = route(async (req) => {
  const secret = process.env.CRON_SECRET;
  const bearer = req.headers.get("authorization") === `Bearer ${secret}`;
  const u = await getUser();
  if (!(secret && bearer) && u?.role !== "admin") throw new ApiError(403, "Доступ запрещён");
  return { created: await processReminders() };
});
