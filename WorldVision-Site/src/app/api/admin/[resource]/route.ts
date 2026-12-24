import { z } from "zod";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { events, news, reports, scripts, standings, teamMembers, teams, users } from "@/db/schema";
import { ApiError, parse, route } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { currentSeason } from "@/lib/queries";
import { ADMIN_ACCESS } from "@/lib/admin";

export const dynamic = "force-dynamic";


export const GET = route<{ resource: string }>(async (_req, { params }) => {
  const r = params.resource;
  if (!ADMIN_ACCESS[r]) throw new ApiError(404, "Неизвестный ресурс");
  await requireRole(ADMIN_ACCESS[r]);
  switch (r) {
    case "teams": {
      const rows = await db
        .select({
          id: teams.id,
          name: teams.name,
          countryCode: teams.countryCode,
          continent: teams.continent,
          status: teams.status,
          active: teams.active,
          captainEmail: teams.captainEmail,
          discord: teams.discord,
          createdAt: teams.createdAt,
          members: sql<number>`(select count(*)::int from ${teamMembers} where ${teamMembers.teamId} = ${teams.id})`,
        })
        .from(teams)
        .orderBy(desc(teams.createdAt));
      return { items: rows };
    }
    case "standings": {
      const s = await currentSeason();
      const rows = await db
        .select({ id: standings.id, teamId: teams.id, name: teams.name, countryCode: teams.countryCode, points: standings.points, wins: standings.wins, participations: standings.participations, trend: standings.trend, level: standings.level })
        .from(standings)
        .innerJoin(teams, eq(teams.id, standings.teamId))
        .where(eq(standings.seasonId, s.id))
        .orderBy(desc(standings.points));
      return { items: rows, season: s.number };
    }
    case "events":
      return { items: await db.select().from(events).orderBy(desc(events.startsAt)) };
    case "scripts":
      return {
        items: await db
          .select({ id: scripts.id, teamId: scripts.teamId, teamName: teams.name, title: scripts.title, authorName: scripts.authorName, updatedAt: scripts.updatedAt, version: scripts.version, size: sql<number>`length(${scripts.content})` })
          .from(scripts)
          .innerJoin(teams, eq(teams.id, scripts.teamId))
          .orderBy(desc(scripts.updatedAt))
          .limit(100),
      };
    case "reports":
      return { items: await db.select().from(reports).orderBy(desc(reports.createdAt)).limit(100) };
    case "users":
      return { items: await db.select({ id: users.id, email: users.email, nickname: users.nickname, role: users.role, provider: users.provider, countryCode: users.countryCode, createdAt: users.createdAt }).from(users).where(sql`${users.provider} <> 'seed'`).orderBy(desc(users.createdAt)).limit(200) };
    case "news":
      return { items: await db.select().from(news).orderBy(desc(news.createdAt)) };
  }
  return { items: [] };
});

const eventSchema = z.object({
  type: z.enum(["registration", "semifinal", "grand_final", "awards", "afterparty"]),
  title: z.string().trim().min(3, "Название: минимум 3 символа").max(120),
  description: z.string().max(1000).default(""),
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date().nullable().optional(),
  streamUrl: z.string().max(300).nullable().optional(),
  chatUrl: z.string().max(300).nullable().optional(),
  teamIds: z.array(z.number().int()).default([]),
});
const newsSchema = z.object({ title: z.string().trim().min(3).max(120), body: z.string().trim().min(5).max(1000), image: z.string().max(400).nullable().optional(), tag: z.string().max(20).default("news") });

export const POST = route<{ resource: string }>(async (req, { params }) => {
  const r = params.resource;
  if (r !== "events" && r !== "news") throw new ApiError(404, "Создание недоступно для этого ресурса");
  await requireRole(ADMIN_ACCESS[r]);
  if (r === "events") {
    const b = await parse(req, eventSchema);
    const s = await currentSeason();
    const [e] = await db.insert(events).values({ ...b, seasonId: s?.id }).returning();
    return { item: e };
  }
  const b = await parse(req, newsSchema);
  const [n] = await db.insert(news).values(b).returning();
  return { item: n };
});
