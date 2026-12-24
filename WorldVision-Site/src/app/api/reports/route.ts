import { z } from "zod";
import { db } from "@/db";
import { reports } from "@/db/schema";
import { parse, rateLimit, route } from "@/lib/api";
import { getUser } from "@/lib/auth";

const schema = z.object({
  email: z.string().trim().email("Укажите email для ответа"),
  subject: z.string().trim().min(3, "Укажите тему").max(120),
  message: z.string().trim().min(10, "Опишите проблему подробнее (от 10 символов)").max(2000),
});

export const POST = route(async (req) => {
  rateLimit(req, "report", 5, 60_000);
  const b = await parse(req, schema);
  const u = await getUser();
  await db.insert(reports).values({ ...b, userId: u?.id ?? null });
  return { ok: true };
});
