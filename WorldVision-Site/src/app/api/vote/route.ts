import { z } from "zod";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, teams, votes } from "@/db/schema";
import { ApiError, parse, rateLimit, route } from "@/lib/api";
import { getUser, requireUser } from "@/lib/auth";
import { verifyCaptcha } from "@/lib/captcha";
import { getMemberships } from "@/lib/queries";

export const dynamic = "force-dynamic";

async function activeEvent() {
  const [open] = await db.select().from(events).where(eq(events.votingOpen, true)).orderBy(desc(events.startsAt)).limit(1);
  if (open) return open;
  const [last] = await db.select().from(events).where(eq(events.type, "grand_final")).orderBy(desc(events.startsAt)).limit(1);
  return last;
}
const isOpen = (e: typeof events.$inferSelect) => e.votingOpen && (!e.votingEndsAt || e.votingEndsAt.getTime() > Date.now());

export const GET = route(async () => {
  const e = await activeEvent();
  if (!e) return { event: null };
  const user = await getUser();
  const open = isOpen(e);
  const finalists = e.teamIds.length
    ? await db.select({ id: teams.id, name: teams.name, countryCode: teams.countryCode, description: teams.description, performance: teams.performance }).from(teams).where(inArray(teams.id, e.teamIds))
    : [];
  const [mine] = user ? await db.select().from(votes).where(and(eq(votes.userId, user.id), eq(votes.eventId, e.id))).limit(1) : [];
  let ownCountries: string[] = [];
  if (user) ownCountries = [user.countryCode, ...(await getMemberships(user.id)).map((m) => m.countryCode)].filter(Boolean) as string[];

  let results: { teamId: number; votes: number; percent: number }[] | null = null;
  let total = 0;
  const counts = await db.select({ teamId: votes.teamId, n: sql<number>`count(*)::int` }).from(votes).where(eq(votes.eventId, e.id)).groupBy(votes.teamId);
  total = counts.reduce((s, c) => s + c.n, 0);
  if (!open || user?.role === "admin") {
    results = finalists
      .map((f) => ({ teamId: f.id, votes: counts.find((c) => c.teamId === f.id)?.n ?? 0, percent: 0 }))
      .map((r) => ({ ...r, percent: total ? Math.round((r.votes / total) * 1000) / 10 : 0 }))
      .sort((a, b) => b.votes - a.votes);
  }
  return {
    event: { id: e.id, title: e.title, description: e.description, startsAt: e.startsAt, votingEndsAt: e.votingEndsAt, streamUrl: e.streamUrl },
    open,
    finalists,
    myVote: mine?.teamId ?? null,
    ownCountries,
    results,
    total,
  };
});

const schema = z.object({ teamId: z.number().int(), captchaToken: z.string(), captchaAnswer: z.string().min(1, "Решите CAPTCHA") });

export const POST = route(async (req) => {
  rateLimit(req, "vote", 15, 60_000);
  const user = await requireUser();
  const b = await parse(req, schema);
  if (!verifyCaptcha(b.captchaToken, b.captchaAnswer)) throw new ApiError(400, "Неверный ответ CAPTCHA");
  const e = await activeEvent();
  if (!e || !isOpen(e)) throw new ApiError(403, "Голосование сейчас закрыто");
  if (!e.teamIds.includes(b.teamId)) throw new ApiError(400, "Эта команда не участвует в финале");
  const [team] = await db.select().from(teams).where(eq(teams.id, b.teamId)).limit(1);
  const own = [user.countryCode, ...(await getMemberships(user.id)).map((m) => m.countryCode)];
  if (team && own.includes(team.countryCode)) throw new ApiError(403, "Нельзя голосовать за команду своей страны");
  try {
    await db.insert(votes).values({ userId: user.id, eventId: e.id, teamId: b.teamId });
  } catch {
    throw new ApiError(409, "Вы уже проголосовали в этом финале");
  }
  return { ok: true };
});
