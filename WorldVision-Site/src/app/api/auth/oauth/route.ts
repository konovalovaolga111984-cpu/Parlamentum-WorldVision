import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, parse, rateLimit, route } from "@/lib/api";
import { createSession, publicUser } from "@/lib/auth";

/**
 * Демо-вход через Discord / Google.
 * В продакшене замените на настоящий OAuth2 (Auth.js / Passport) и отключите DEMO_MODE=false.
 */
const schema = z.object({
  provider: z.enum(["discord", "google"]),
  nickname: z.string().trim().min(2, "Введите никнейм (мин. 2 символа)").max(24),
});

export const POST = route(async (req) => {
  if (process.env.DEMO_MODE === "false") throw new ApiError(501, "OAuth не настроен на сервере");
  rateLimit(req, "oauth", 10, 60_000);
  const b = await parse(req, schema);
  const email = `${b.nickname.toLowerCase().replace(/[^a-z0-9]/g, "") || "user"}@${b.provider}.oauth.demo`;
  let [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!u) {
    [u] = await db.insert(users).values({ email, nickname: b.nickname, provider: b.provider }).returning();
  }
  await createSession(u.id);
  return { user: publicUser(u) };
});
