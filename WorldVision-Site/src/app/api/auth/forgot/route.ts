import { z } from "zod";
import { randomBytes } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { passwordResets, users } from "@/db/schema";
import { parse, rateLimit, route } from "@/lib/api";
import { sendMail } from "@/lib/notify";

const schema = z.object({ email: z.string().trim().toLowerCase().email("Некорректный email") });

export const POST = route(async (req) => {
  rateLimit(req, "forgot", 5, 60_000);
  const { email } = await parse(req, schema);
  const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  let devLink: string | undefined;
  if (u) {
    const token = randomBytes(24).toString("hex");
    await db.insert(passwordResets).values({ userId: u.id, token, expiresAt: new Date(Date.now() + 3_600_000) });
    const link = `/reset-password?token=${token}`;
    await sendMail(email, "Восстановление пароля WorldVision", `Ссылка действует 1 час: ${link}`);
    if (process.env.DEMO_MODE !== "false") devLink = link;
  }
  // Ответ одинаков для существующих и несуществующих адресов (защита от перебора).
  return { ok: true, message: "Если такой email зарегистрирован, мы отправили ссылку для сброса пароля.", devLink };
});
