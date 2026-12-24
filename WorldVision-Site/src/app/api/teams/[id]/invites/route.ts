import { z } from "zod";
import { randomBytes } from "crypto";
import { db } from "@/db";
import { invites } from "@/db/schema";
import { num, parse, route } from "@/lib/api";
import { requireTeamRole, requireUser } from "@/lib/auth";
import { sendMail } from "@/lib/notify";

const schema = z.object({
  memberId: z.number().int().optional(),
  role: z.enum(["editor", "performer"]),
  email: z.string().trim().email("Некорректный email").optional().or(z.literal("")),
});

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain"]);
  const b = await parse(req, schema);
  const token = randomBytes(16).toString("hex");
  const [inv] = await db
    .insert(invites)
    .values({ token, teamId, memberId: b.memberId ?? null, role: b.role, email: b.email || null, createdBy: user.id })
    .returning();
  const link = `/join/${token}`;
  if (b.email) await sendMail(b.email, "Приглашение в команду WorldVision", `Присоединяйтесь: ${link}`);
  return { invite: inv, link };
});
