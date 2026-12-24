import { desc, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { reports, scripts, teams, users, visits, votes } from "@/db/schema";
import { route } from "@/lib/api";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  await requireRole(["admin", "moderator"]);
  const since = new Date(Date.now() - 14 * 86_400_000);
  const [u] = await db.select({ n: sql<number>`count(*)::int` }).from(users).where(sql`${users.provider} <> 'seed'`);
  const [seedU] = await db.select({ n: sql<number>`count(*)::int` }).from(users);
  const [v] = await db.select({ n: sql<number>`count(*)::int` }).from(votes);
  const [sc] = await db.select({ n: sql<number>`count(*)::int` }).from(scripts);
  const [rp] = await db.select({ n: sql<number>`count(*)::int` }).from(reports).where(eq(reports.status, "open"));
  const teamStatus = await db.select({ status: teams.status, n: sql<number>`count(*)::int` }).from(teams).groupBy(teams.status);
  const byDay = await db
    .select({ day: sql<string>`to_char(${visits.createdAt}, 'YYYY-MM-DD')`, n: sql<number>`count(*)::int` })
    .from(visits)
    .where(gt(visits.createdAt, since))
    .groupBy(sql`1`)
    .orderBy(sql`1`);
  const byCountry = await db
    .select({ country: visits.country, n: sql<number>`count(*)::int` })
    .from(visits)
    .where(gt(visits.createdAt, since))
    .groupBy(visits.country)
    .orderBy(desc(sql`count(*)`))
    .limit(10);
  const byPath = await db
    .select({ path: visits.path, n: sql<number>`count(*)::int` })
    .from(visits)
    .where(gt(visits.createdAt, since))
    .groupBy(visits.path)
    .orderBy(desc(sql`count(*)`))
    .limit(8);
  const byContinent = await db.select({ continent: teams.continent, n: sql<number>`count(*)::int` }).from(teams).groupBy(teams.continent);
  const [vis] = await db.select({ n: sql<number>`count(*)::int` }).from(visits).where(gt(visits.createdAt, since));
  return {
    totals: { users: u.n, allUsers: seedU.n, votes: v.n, scripts: sc.n, openReports: rp.n, visits14d: vis.n },
    teamStatus,
    byDay,
    byCountry,
    byPath,
    byContinent,
  };
});
