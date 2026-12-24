import { ApiError, route } from "@/lib/api";
import { currentSeason, seasonRows } from "@/lib/queries";

export const dynamic = "force-dynamic";

/** API для Discord-бота. Если задан BOT_API_KEY — требуется заголовок x-api-key. */
export const GET = route(async (req) => {
  const key = process.env.BOT_API_KEY;
  if (key && req.headers.get("x-api-key") !== key) throw new ApiError(401, "Неверный API-ключ");
  const limit = Math.min(50, Number(req.nextUrl.searchParams.get("limit")) || 10);
  const s = await currentSeason();
  const rows = s ? await seasonRows(s.id) : [];
  return {
    season: s?.number,
    leaderboard: rows.slice(0, limit).map((r) => ({ rank: r.rank, team: r.name, country: r.countryCode, points: r.points, wins: r.wins })),
  };
});
