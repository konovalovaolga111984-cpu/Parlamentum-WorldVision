import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { seasons, standings, teamMembers, teams } from "@/db/schema";

export async function currentSeason() {
  const [s] = await db.select().from(seasons).where(eq(seasons.status, "current")).limit(1);
  return s;
}

export async function getMemberships(userId: number) {
  return db
    .select({
      teamId: teams.id,
      teamName: teams.name,
      role: teamMembers.role,
      countryCode: teams.countryCode,
      status: teams.status,
    })
    .from(teamMembers)
    .innerJoin(teams, eq(teams.id, teamMembers.teamId))
    .where(eq(teamMembers.userId, userId));
}

/** Строки рейтинга сезона (только одобренные команды) с рассчитанным местом. */
export async function seasonRows(seasonId: number) {
  const rows = await db
    .select({
      standingId: standings.id,
      teamId: teams.id,
      name: teams.name,
      countryCode: teams.countryCode,
      continent: teams.continent,
      active: teams.active,
      createdAt: teams.createdAt,
      performance: teams.performance,
      description: teams.description,
      points: standings.points,
      wins: standings.wins,
      participations: standings.participations,
      trend: standings.trend,
      level: standings.level,
      history: standings.history,
    })
    .from(standings)
    .innerJoin(teams, eq(teams.id, standings.teamId))
    .where(and(eq(standings.seasonId, seasonId), eq(teams.status, "active")))
    .orderBy(desc(standings.points), asc(teams.nameKey));
  return rows.map((r, i) => ({ ...r, rank: i + 1 }));
}

export async function getTeamMembers(teamId: number) {
  return db.select().from(teamMembers).where(eq(teamMembers.teamId, teamId)).orderBy(asc(teamMembers.id));
}

export const ROLE_LIMITS: Record<string, number> = { captain: 1, editor: 2, performer: 2 };
export const MAX_MEMBERS = 5;
