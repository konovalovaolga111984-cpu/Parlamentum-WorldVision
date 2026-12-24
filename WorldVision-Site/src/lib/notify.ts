import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { eventReminders, events, notifications, users } from "@/db/schema";

/** Отправка в Discord webhook (DISCORD_WEBHOOK_URL). */
export async function sendDiscord(content: string) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) return { sent: false, reason: "DISCORD_WEBHOOK_URL не настроен" };
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "WorldVision", content }),
    });
    return { sent: r.ok, reason: r.ok ? "" : `HTTP ${r.status}` };
  } catch (e) {
    return { sent: false, reason: String(e) };
  }
}

/** Email-рассылка. Без SMTP-провайдера пишет в лог (подключите Resend/SendGrid в проде). */
export async function sendMail(to: string, subject: string, text: string) {
  console.log(`[mail] to=${to} subject="${subject}"\n${text}`);
}

const H = 3_600_000;

/** Создаёт уведомления-напоминания (48ч / 24ч / 1ч) для пользователей. */
export async function processReminders(userId?: number) {
  const rows = await db
    .select({ r: eventReminders, e: events, email: users.email })
    .from(eventReminders)
    .innerJoin(events, eq(events.id, eventReminders.eventId))
    .innerJoin(users, eq(users.id, eventReminders.userId))
    .where(userId ? eq(eventReminders.userId, userId) : undefined);
  const now = Date.now();
  let created = 0;
  for (const { r, e, email } of rows) {
    const start = e.startsAt.getTime();
    const passed = r.hours.filter((h) => !r.sent.includes(h) && now >= start - h * H);
    if (!passed.length) continue;
    await db
      .update(eventReminders)
      .set({ sent: [...r.sent, ...passed] })
      .where(and(eq(eventReminders.id, r.id)));
    if (now >= start) continue;
    const h = Math.min(...passed);
    const title = `⏰ Через ${h} ч: ${e.title}`;
    const body = `Событие начнётся ${e.startsAt.toISOString().replace("T", " ").slice(0, 16)} UTC.`;
    await db.insert(notifications).values({ userId: r.userId, title, body, link: "/schedule" });
    await sendMail(email, title, body);
    created++;
  }
  return created;
}
