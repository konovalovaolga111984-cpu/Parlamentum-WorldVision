import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { seasons } from "@/db/schema";
import { route } from "@/lib/api";
import { CONTINENTS } from "@/lib/countries";
import { seasonRows } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const sp = req.nextUrl.searchParams;
  const all = await db.select().from(seasons).orderBy(desc(seasons.number));
  const wanted = sp.get("season");
  const season = (wanted && all.find((s) => String(s.number) === wanted)) || all.find((s) => s.status === "current") || all[0];
  if (!season) return { season: null, seasons: [], rows: [], charts: null };

  const base = await seasonRows(season.id);
  const continent = sp.get("continent");
  const country = sp.get("country");
  const q = (sp.get("q") || "").trim().toLowerCase();
  const onlyActive = sp.get("active") === "1";
  const sort = sp.get("sort") || "points";

  let rows = base.filter(
    (r) =>
      (!continent || continent === "all" || r.continent === continent) &&
      (!country || r.countryCode === country.toUpperCase()) &&
      (!onlyActive || r.active) &&
      (!q || r.name.toLowerCase().includes(q)),
  );
  rows = [...rows].sort((a, b) => {
    if (sort === "wins") return b.wins - a.wins || b.points - a.points;
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "date") return b.createdAt.getTime() - a.createdAt.getTime();
    return b.points - a.points;
  });

  const top10 = base.slice(0, 10).map((r) => ({ teamId: r.teamId, name: r.name, countryCode: r.countryCode, history: r.history }));
  const continents = CONTINENTS.map((c) => ({
    continent: c,
    points: base.filter((r) => r.continent === c).reduce((s, r) => s + r.points, 0),
    teams: base.filter((r) => r.continent === c).length,
  }));
  const activity: Record<string, number> = {};
  for (const r of base) activity[r.countryCode] = (activity[r.countryCode] || 0) + r.participations;

  void asc;
  void eq;
  return {
    season: { number: season.number, name: season.name, status: season.status },
    seasons: all.map((s) => ({ number: s.number, name: s.name, status: s.status })),
    rows: rows.map(({ history, description, performance, ...r }) => {
      void history;
      void description;
      void performance;
      return r;
    }),
    charts: { top10, continents, activity },
  };
});
