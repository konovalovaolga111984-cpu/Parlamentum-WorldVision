import { z } from "zod";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, parse, rateLimit, route } from "@/lib/api";
import { createSession, publicUser } from "@/lib/auth";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Некорректный email").max(120),
  password: z.string().min(6, "Пароль должен быть не короче 6 символов").max(100),
  nickname: z.string().trim().min(2, "Никнейм: минимум 2 символа").max(24, "Никнейм: максимум 24 символа"),
  countryCode: z.string().length(2).optional(),
});

export const POST = route(async (req) => {
  rateLimit(req, "register", 10, 60_000);
  const b = await parse(req, schema);
  const [exists] = await db.select({ id: users.id }).from(users).where(eq(users.email, b.email)).limit(1);
  if (exists) throw new ApiError(409, "Этот email уже зарегистрирован");
  const [u] = await db
    .insert(users)
    .values({ email: b.email, nickname: b.nickname, passwordHash: await bcrypt.hash(b.password, 10), countryCode: b.countryCode?.toUpperCase() })
    .returning();
  await createSession(u.id);
  return { user: publicUser(u) };
});
