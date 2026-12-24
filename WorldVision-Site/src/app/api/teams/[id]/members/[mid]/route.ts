import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { ApiError, num, parse, route } from "@/lib/api";
import { requireTeamRole, requireUser } from "@/lib/auth";
import { getTeamMembers, ROLE_LIMITS } from "@/lib/queries";

const schema = z.object({
  nickname: z.string().trim().min(2).max(24).optional(),
  role: z.enum(["editor", "performer"]).optional(),
});

async function load(teamId: number, mid: number) {
  const [m] = await db.select().from(teamMembers).where(and(eq(teamMembers.id, mid), eq(teamMembers.teamId, teamId))).limit(1);
  if (!m) throw new ApiError(404, "Участник не найден");
  return m;
}

export const PATCH = route<{ id: string; mid: string }>(async (req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain"]);
  const m = await load(teamId, num(params.mid));
  const b = await parse(req, schema);
  if (m.role === "captain" && b.role) throw new ApiError(400, "Роль командира изменить нельзя");
  if (b.role && b.role !== m.role) {
    const members = await getTeamMembers(teamId);
    if (members.filter((x) => x.role === b.role).length >= ROLE_LIMITS[b.role]) throw new ApiError(400, "Для этой роли нет свободных мест");
  }
  const [n] = await db.update(teamMembers).set(b).where(eq(teamMembers.id, m.id)).returning();
  return { member: n };
});

export const DELETE = route<{ id: string; mid: string }>(async (_req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain"]);
  const m = await load(teamId, num(params.mid));
  if (m.role === "captain") throw new ApiError(400, "Командира удалить нельзя");
  await db.delete(teamMembers).where(eq(teamMembers.id, m.id));
  return { ok: true };
});
