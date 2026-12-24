import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { scriptRevisions, scripts } from "@/db/schema";
import { ApiError, num, route } from "@/lib/api";
import { requireTeamRole, requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const GET = route<{ id: string; sid: string }>(async (_req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain", "editor", "performer"]);
  const sid = num(params.sid);
  const [s] = await db.select({ teamId: scripts.teamId }).from(scripts).where(eq(scripts.id, sid)).limit(1);
  if (!s || s.teamId !== teamId) throw new ApiError(404, "Документ не найден");
  const revisions = await db.select().from(scriptRevisions).where(eq(scriptRevisions.scriptId, sid)).orderBy(desc(scriptRevisions.createdAt)).limit(40);
  return { revisions };
});
