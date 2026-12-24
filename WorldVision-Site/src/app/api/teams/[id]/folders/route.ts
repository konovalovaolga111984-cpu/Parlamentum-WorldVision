import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { scriptFolders, scripts } from "@/db/schema";
import { ApiError, num, parse, route } from "@/lib/api";
import { requireTeamRole, requireUser } from "@/lib/auth";

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain", "editor"]);
  const { name } = await parse(req, z.object({ name: z.string().trim().min(1, "Введите название папки").max(40) }));
  const [f] = await db.insert(scriptFolders).values({ teamId, name }).returning();
  return { folder: f };
});

export const DELETE = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain", "editor"]);
  const fid = num(req.nextUrl.searchParams.get("folderId") ?? "", "folderId");
  const [f] = await db.select().from(scriptFolders).where(and(eq(scriptFolders.id, fid), eq(scriptFolders.teamId, teamId))).limit(1);
  if (!f) throw new ApiError(404, "Папка не найдена");
  await db.update(scripts).set({ folderId: null }).where(eq(scripts.folderId, fid));
  await db.delete(scriptFolders).where(eq(scriptFolders.id, fid));
  return { ok: true };
});
