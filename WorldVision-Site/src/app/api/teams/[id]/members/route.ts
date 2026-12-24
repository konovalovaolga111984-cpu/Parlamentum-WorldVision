import { z } from "zod";
import { db } from "@/db";
import { teamMembers } from "@/db/schema";
import { ApiError, num, parse, route } from "@/lib/api";
import { requireTeamRole, requireUser } from "@/lib/auth";
import { getTeamMembers, MAX_MEMBERS, ROLE_LIMITS } from "@/lib/queries";

const schema = z.object({
  nickname: z.string().trim().min(2, "Никнейм: минимум 2 символа").max(24),
  role: z.enum(["editor", "performer"]),
  email: z.string().trim().email().optional().or(z.literal("")),
});

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain"]);
  const b = await parse(req, schema);
  const members = await getTeamMembers(teamId);
  if (members.length >= MAX_MEMBERS) throw new ApiError(400, "В команде максимум 5 человек");
  if (members.filter((m) => m.role === b.role).length >= ROLE_LIMITS[b.role]) throw new ApiError(400, `Достигнут лимит для роли «${b.role}»`);
  if (members.some((m) => m.nickname.toLowerCase() === b.nickname.toLowerCase())) throw new ApiError(400, "Такой никнейм уже есть в команде");
  const [m] = await db.insert(teamMembers).values({ teamId, nickname: b.nickname, role: b.role, email: b.email || null }).returning();
  return { member: m };
});
