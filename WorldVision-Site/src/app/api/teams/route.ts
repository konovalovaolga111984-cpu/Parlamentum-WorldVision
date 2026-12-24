import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { notifications, teamMembers, teams, users } from "@/db/schema";
import { ApiError, parse, rateLimit, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { CONTINENT_OF, isCountry } from "@/lib/countries";

export const dynamic = "force-dynamic";

const nick = z.string().trim().min(2, "Никнейм: минимум 2 символа").max(24, "Никнейм: максимум 24 символа");
const schema = z.object({
  name: z.string().trim().min(3, "Название: минимум 3 символа").max(40, "Название: максимум 40 символов"),
  countryCode: z.string().length(2).refine(isCountry, "Выберите страну"),
  captainEmail: z.string().trim().toLowerCase().email("Некорректный email капитана"),
  discord: z.string().trim().max(120).optional().or(z.literal("")),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  captain: nick,
  editor1: nick,
  editor2: nick,
  performer1: nick,
  performer2: nick.optional().or(z.literal("")),
});

export const GET = route(async (req) => {
  const name = req.nextUrl.searchParams.get("checkName");
  if (name !== null) {
    const [t] = await db.select({ id: teams.id }).from(teams).where(eq(teams.nameKey, name.trim().toLowerCase())).limit(1);
    return { available: !t };
  }
  const rows = await db
    .select({ id: teams.id, name: teams.name, countryCode: teams.countryCode, continent: teams.continent })
    .from(teams)
    .where(eq(teams.status, "active"));
  return { teams: rows };
});

export const POST = route(async (req) => {
  rateLimit(req, "team-register", 10, 60_000);
  const user = await requireUser();
  const b = await parse(req, schema);
  const nicks = [b.captain, b.editor1, b.editor2, b.performer1, b.performer2 || ""].filter(Boolean).map((n) => n.toLowerCase());
  if (new Set(nicks).size !== nicks.length) throw new ApiError(400, "Никнеймы участников должны быть уникальными");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(teams).where(and(eq(teams.captainId, user.id), eq(teams.status, "pending")));
  if (n >= 2) throw new ApiError(400, "У вас уже есть заявки на проверке");

  let team;
  try {
    [team] = await db
      .insert(teams)
      .values({
        name: b.name,
        nameKey: b.name.toLowerCase(),
        countryCode: b.countryCode.toUpperCase(),
        continent: CONTINENT_OF[b.countryCode.toUpperCase()],
        captainId: user.id,
        captainEmail: b.captainEmail,
        discord: b.discord || null,
        description: b.description || null,
        status: "pending",
      })
      .returning();
  } catch {
    throw new ApiError(409, "Команда с таким названием уже существует");
  }
  const members = [
    { teamId: team.id, userId: user.id, nickname: b.captain, email: b.captainEmail, role: "captain" },
    { teamId: team.id, nickname: b.editor1, role: "editor" },
    { teamId: team.id, nickname: b.editor2, role: "editor" },
    { teamId: team.id, nickname: b.performer1, role: "performer" },
    ...(b.performer2 ? [{ teamId: team.id, nickname: b.performer2, role: "performer" }] : []),
  ];
  await db.insert(teamMembers).values(members);
  if (user.role === "viewer") await db.update(users).set({ role: "captain" }).where(eq(users.id, user.id));
  await db.insert(notifications).values({
    userId: user.id,
    title: `Заявка «${team.name}» отправлена`,
    body: "Команда на проверке у модераторов. Обычно это занимает до 48 часов.",
    link: "/dashboard",
  });
  return { team };
});
