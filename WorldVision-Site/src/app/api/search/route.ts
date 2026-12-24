import { and, eq, ilike } from "drizzle-orm";
import { db } from "@/db";
import { teamMembers, teams } from "@/db/schema";
import { rateLimit, route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  rateLimit(req, "search", 60, 60_000);
  const q = (req.nextUrl.searchParams.get("q") || "").trim().slice(0, 40).replace(/[%_]/g, "");
  if (q.length < 2) return { teams: [], players: [] };
  const found = await db
    .select({ id: teams.id, name: teams.name, countryCode: teams.countryCode })
    .from(teams)
    .where(and(eq(teams.status, "active"), ilike(teams.name, `%${q}%`)))
    .limit(6);
  const players = await db
    .select({ nickname: teamMembers.nickname, role: teamMembers.role, teamId: teams.id, teamName: teams.name })
    .from(teamMembers)
    .innerJoin(teams, eq(teams.id, teamMembers.teamId))
    .where(and(eq(teams.status, "active"), ilike(teamMembers.nickname, `%${q}%`)))
    .limit(6);
  return { teams: found, players };
});
