import { z } from "zod";
import bcrypt from "bcryptjs";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { passwordResets, users } from "@/db/schema";
import { ApiError, parse, rateLimit, route } from "@/lib/api";

const schema = z.object({ token: z.string().min(10), password: z.string().min(6, "Пароль должен быть не короче 6 символов").max(100) });

export const POST = route(async (req) => {
  rateLimit(req, "reset", 10, 60_000);
  const b = await parse(req, schema);
  const [r] = await db
    .select()
    .from(passwordResets)
    .where(and(eq(passwordResets.token, b.token), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date())))
    .limit(1);
  if (!r) throw new ApiError(400, "Ссылка недействительна или устарела");
  await db.update(users).set({ passwordHash: await bcrypt.hash(b.password, 10) }).where(eq(users.id, r.userId));
  await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, r.id));
  return { ok: true };
});
