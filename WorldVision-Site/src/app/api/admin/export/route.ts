import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { standings, teams, users, votes } from "@/db/schema";
import { ApiError, route } from "@/lib/api";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

const esc = (v: unknown) => {
  const s = v instanceof Date ? v.toISOString() : String(v ?? "");
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const html = (v: unknown) => String(v instanceof Date ? v.toISOString() : (v ?? "")).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

export const GET = route(async (req) => {
  await requireRole(["admin"]);
  const type = req.nextUrl.searchParams.get("type") || "teams";
  const format = req.nextUrl.searchParams.get("format") === "xls" ? "xls" : "csv";
  let rows: Record<string, unknown>[] = [];
  if (type === "teams") rows = await db.select({ id: teams.id, name: teams.name, country: teams.countryCode, continent: teams.continent, status: teams.status, active: teams.active, captain_email: teams.captainEmail, created_at: teams.createdAt }).from(teams).orderBy(teams.id);
  else if (type === "standings")
    rows = await db.select({ team: teams.name, country: teams.countryCode, season_id: standings.seasonId, points: standings.points, wins: standings.wins, participations: standings.participations, level: standings.level }).from(standings).innerJoin(teams, eq(teams.id, standings.teamId)).orderBy(standings.seasonId, desc(standings.points));
  else if (type === "users") rows = await db.select({ id: users.id, email: users.email, nickname: users.nickname, role: users.role, provider: users.provider, country: users.countryCode, created_at: users.createdAt }).from(users).where(sql`${users.provider} <> 'seed'`);
  else if (type === "votes") rows = await db.select({ team: teams.name, votes: sql<number>`count(*)::int` }).from(votes).innerJoin(teams, eq(teams.id, votes.teamId)).groupBy(teams.name).orderBy(desc(sql`count(*)`));
  else throw new ApiError(400, "Неизвестный тип экспорта");

  const cols = rows[0] ? Object.keys(rows[0]) : [];
  if (format === "csv") {
    const body = "\ufeff" + [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
    return new Response(body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="worldvision-${type}.csv"` } });
  }
  const table = `<html><head><meta charset="utf-8"></head><body><table border="1"><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr>${rows.map((r) => `<tr>${cols.map((c) => `<td>${html(r[c])}</td>`).join("")}</tr>`).join("")}</table></body></html>`;
  return new Response(table, { headers: { "content-type": "application/vnd.ms-excel; charset=utf-8", "content-disposition": `attachment; filename="worldvision-${type}.xls"` } });
});
