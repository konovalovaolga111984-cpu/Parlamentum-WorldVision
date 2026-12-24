import { and, count, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { invites, seasons, standings, teams } from "@/db/schema";
import { route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getMemberships, getTeamMembers } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const user = await requireUser();
  const ms = await getMemberships(user.id);
  const out = [];
  for (const m of ms) {
    const [team] = await db.select().from(teams).where(eq(teams.id, m.teamId)).limit(1);
    const members = await getTeamMembers(m.teamId);
    const st = await db.select({ s: standings, season: seasons }).from(standings).innerJoin(seasons, eq(seasons.id, standings.seasonId)).where(eq(standings.teamId, m.teamId)).orderBy(desc(seasons.number));
    const history = [];
    for (const { s, season } of st) {
      const [{ better }] = await db
        .select({ better: count() })
        .from(standings)
        .innerJoin(teams, eq(teams.id, standings.teamId))
        .where(and(eq(standings.seasonId, season.id), gt(standings.points, s.points), eq(teams.status, "active")));
      history.push({
        season: season.number,
        seasonName: season.name,
        current: season.status === "current",
        points: s.points,
        wins: s.wins,
        participations: s.participations,
        trend: s.trend,
        level: s.level,
        rank: better + 1,
      });
    }
    const myInvites = m.role === "captain" ? await db.select().from(invites).where(eq(invites.teamId, m.teamId)).orderBy(desc(invites.createdAt)).limit(10) : [];
    out.push({ team, myRole: m.role, members, history, current: history.find((h) => h.current) ?? null, invites: myInvites });
  }
  return { teams: out };
});
