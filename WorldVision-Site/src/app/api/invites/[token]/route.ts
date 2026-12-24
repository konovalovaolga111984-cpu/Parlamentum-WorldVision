import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { invites, teamMembers, teams, users } from "@/db/schema";
import { ApiError, parse, route } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getTeamMembers, MAX_MEMBERS, ROLE_LIMITS } from "@/lib/queries";
import { z } from "zod";

async function load(token: string) {
  const [inv] = await db.select().from(invites).where(and(eq(invites.token, token), isNull(invites.usedAt))).limit(1);
  if (!inv) throw new ApiError(404, "Приглашение недействительно или уже использовано");
  const [team] = await db.select().from(teams).where(eq(teams.id, inv.teamId)).limit(1);
  return { inv, team };
}

export const GET = route<{ token: string }>(async (_req, { params }) => {
  const { inv, team } = await load(params.token);
  return { role: inv.role, team: { id: team.id, name: team.name, countryCode: team.countryCode } };
});

export const POST = route<{ token: string }>(async (req, { params }) => {
  const user = await requireUser();
  await parse(req, z.object({}).passthrough());
  const { inv, team } = await load(params.token);
  const members = await getTeamMembers(team.id);
  if (members.some((m) => m.userId === user.id)) throw new ApiError(400, "Вы уже состоите в этой команде");
  let slot = inv.memberId ? members.find((m) => m.id === inv.memberId && !m.userId) : undefined;
  if (!slot) {
    if (members.length >= MAX_MEMBERS) throw new ApiError(400, "В команде нет свободных мест");
    if (members.filter((m) => m.role === inv.role).length >= ROLE_LIMITS[inv.role]) throw new ApiError(400, "Нет свободных мест для этой роли");
    [slot] = await db.insert(teamMembers).values({ teamId: team.id, userId: user.id, nickname: user.nickname, email: user.email, role: inv.role }).returning();
  } else {
    await db.update(teamMembers).set({ userId: user.id, email: user.email }).where(eq(teamMembers.id, slot.id));
  }
  await db.update(invites).set({ usedAt: new Date() }).where(eq(invites.id, inv.id));
  if (user.role === "viewer") await db.update(users).set({ role: inv.role }).where(eq(users.id, user.id));
  return { ok: true, teamId: team.id };
});
