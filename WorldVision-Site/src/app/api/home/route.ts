import { and, asc, desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, news, seasons, teams } from "@/db/schema";
import { route } from "@/lib/api";
import { currentSeason, seasonRows } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const season = await currentSeason();
  const rows = season ? await seasonRows(season.id) : [];
  const [next] = await db
    .select()
    .from(events)
    .where(and(eq(events.type, "grand_final"), gt(events.startsAt, new Date())))
    .orderBy(asc(events.startsAt))
    .limit(1);
  const [live] = await db.select().from(events).where(eq(events.votingOpen, true)).orderBy(desc(events.startsAt)).limit(1);
  const newsRows = await db.select().from(news).orderBy(desc(news.createdAt)).limit(6);
  const countries = await db
    .selectDistinct({ code: teams.countryCode })
    .from(teams)
    .where(and(eq(teams.status, "active"), eq(teams.active, true)));
  const [{ n: seasonCount }] = await db.select({ n: sql<number>`count(*)::int` }).from(seasons);
  return {
    season: season && { id: season.id, number: season.number, name: season.name },
    next,
    live: live && live.votingEndsAt && live.votingEndsAt > new Date() ? { id: live.id, title: live.title, votingEndsAt: live.votingEndsAt } : null,
    news: newsRows,
    top: rows.slice(0, 5),
    countries: countries.map((c) => c.code),
    stats: { teams: rows.length, countries: countries.length, seasons: seasonCount },
  };
});
