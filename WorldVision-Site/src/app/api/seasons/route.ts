import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { seasons, teams } from "@/db/schema";
import { route } from "@/lib/api";
import { seasonRows } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const all = await db.select().from(seasons).where(eq(seasons.status, "archive")).orderBy(desc(seasons.number));
  const out = [];
  for (const s of all) {
    const rows = await seasonRows(s.id);
    const winner = s.winnerTeamId ? (await db.select().from(teams).where(eq(teams.id, s.winnerTeamId)).limit(1))[0] : null;
    out.push({
      id: s.id,
      number: s.number,
      name: s.name,
      startsAt: s.startsAt,
      endsAt: s.endsAt,
      stats: s.stats,
      highlights: s.highlights,
      winner: winner && { id: winner.id, name: winner.name, countryCode: winner.countryCode, description: winner.description, performance: winner.performance },
      top5: rows.slice(0, 5).map((r) => ({ teamId: r.teamId, name: r.name, countryCode: r.countryCode, points: r.points, rank: r.rank })),
    });
  }
  return { seasons: out };
});
