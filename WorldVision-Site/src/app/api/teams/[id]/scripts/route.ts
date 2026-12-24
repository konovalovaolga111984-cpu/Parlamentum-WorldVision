import { z } from "zod";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { scriptFolders, scriptRevisions, scripts, teams } from "@/db/schema";
import { ApiError, num, parse, route } from "@/lib/api";
import { requireTeamRole, requireUser } from "@/lib/auth";
import { cleanHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export const GET = route<{ id: string }>(async (_req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  const role = await requireTeamRole(user, teamId, ["captain", "editor", "performer"]);
  const [team] = await db.select({ id: teams.id, name: teams.name, countryCode: teams.countryCode }).from(teams).where(eq(teams.id, teamId)).limit(1);
  if (!team) throw new ApiError(404, "Команда не найдена");
  const folders = await db.select().from(scriptFolders).where(eq(scriptFolders.teamId, teamId)).orderBy(asc(scriptFolders.id));
  const list = await db
    .select({ id: scripts.id, title: scripts.title, folderId: scripts.folderId, tags: scripts.tags, updatedAt: scripts.updatedAt })
    .from(scripts)
    .where(eq(scripts.teamId, teamId))
    .orderBy(desc(scripts.updatedAt));
  return {
    team,
    role,
    canWrite: role === "captain" || role === "editor" || role === "staff",
    canDelete: role === "captain" || role === "editor" || role === "staff",
    me: { id: user.id, nickname: user.nickname },
    folders,
    scripts: list,
  };
});

const schema = z.object({
  title: z.string().trim().min(1, "Введите название").max(120),
  folderId: z.number().int().nullable().optional(),
  content: z.string().max(100_000).optional(),
  tags: z.array(z.string().trim().max(24)).max(10).optional(),
});

export const POST = route<{ id: string }>(async (req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain", "editor"]);
  const b = await parse(req, schema);
  if (b.folderId) {
    const [f] = await db.select().from(scriptFolders).where(and(eq(scriptFolders.id, b.folderId), eq(scriptFolders.teamId, teamId))).limit(1);
    if (!f) throw new ApiError(400, "Папка не найдена");
  }
  const content = cleanHtml(b.content ?? "");
  const [s] = await db
    .insert(scripts)
    .values({ teamId, folderId: b.folderId ?? null, title: b.title, content, tags: b.tags ?? [], authorId: user.id, authorName: user.nickname })
    .returning();
  await db.insert(scriptRevisions).values({ scriptId: s.id, userId: user.id, userName: user.nickname, summary: "Создан документ", content, version: 1 });
  return { script: s };
});
