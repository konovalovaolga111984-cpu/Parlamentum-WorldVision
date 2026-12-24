import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { isCountry } from "@/lib/countries";
import { parse, route } from "@/lib/api";
import { publicUser, requireUser } from "@/lib/auth";

const schema = z.object({
  nickname: z.string().trim().min(2).max(24).optional(),
  countryCode: z.string().length(2).refine(isCountry, "Неизвестная страна").nullable().optional(),
  bio: z.string().max(300).nullable().optional(),
});

export const PATCH = route(async (req) => {
  const u = await requireUser();
  const b = await parse(req, schema);
  const [n] = await db.update(users).set(b).where(eq(users.id, u.id)).returning();
  return { user: publicUser(n) };
});
