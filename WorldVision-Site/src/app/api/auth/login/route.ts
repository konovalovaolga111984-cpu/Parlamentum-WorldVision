import { z } from "zod";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ApiError, parse, rateLimit, route } from "@/lib/api";
import { createSession, publicUser } from "@/lib/auth";

const schema = z.object({
  email: z.string().trim().toLowerCase().email("Некорректный email"),
  password: z.string().min(1, "Введите пароль"),
});

export const POST = route(async (req) => {
  rateLimit(req, "login", 10, 60_000);
  const b = await parse(req, schema);
  const [u] = await db.select().from(users).where(eq(users.email, b.email)).limit(1);
  if (!u?.passwordHash || !(await bcrypt.compare(b.password, u.passwordHash)))
    throw new ApiError(401, "Неверный email или пароль");
  await createSession(u.id);
  return { user: publicUser(u) };
});
