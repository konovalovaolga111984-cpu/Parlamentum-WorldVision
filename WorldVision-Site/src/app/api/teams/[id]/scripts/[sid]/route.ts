import { z } from "zod";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { scriptRevisions, scripts } from "@/db/schema";
import { ApiError, num, parse, route } from "@/lib/api";
import { requireTeamRole, requireUser } from "@/lib/auth";
import { cleanHtml } from "@/lib/sanitize";
import { active, touch } from "@/lib/presence";

export const dynamic = "force-dynamic";

async function load(teamId: number, sid: number) {
  const [s] = await db.select().from(scripts).where(and(eq(scripts.id, sid), eq(scripts.teamId, teamId))).limit(1);
  if (!s) throw new ApiError(404, "Документ не найден");
  return s;
}

/** GET ?since=<version> — long-polling для совместного редактирования: если версия не изменилась, контент не возвращается. */
export const GET = route<{ id: string; sid: string }>(async (req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain", "editor", "performer"]);
  const s = await load(teamId, num(params.sid));
  touch(s.id, user.id, user.nickname);
  const [last] = await db.select().from(scriptRevisions).where(eq(scriptRevisions.scriptId, s.id)).orderBy(desc(scriptRevisions.createdAt)).limit(1);
  const since = Number(req.nextUrl.searchParams.get("since") || 0);
  const meta = { editors: active(s.id, user.id), lastEditor: last?.userName ?? s.authorName };
  if (since && since === s.version) return { unchanged: true, version: s.version, ...meta };
  return { script: s, ...meta };
});

const schema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  content: z.string().max(100_000).optional(),
  tags: z.array(z.string().trim().max(24)).max(10).optional(),
  folderId: z.number().int().nullable().optional(),
  baseVersion: z.number().int(),
  force: z.boolean().optional(),
  summary: z.string().max(80).optional(),
});

export const PUT = route<{ id: string; sid: string }>(async (req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain", "editor"]);
  const s = await load(teamId, num(params.sid));
  const b = await parse(req, schema);
  if (!b.force && b.baseVersion !== s.version) {
    const [last] = await db.select().from(scriptRevisions).where(eq(scriptRevisions.scriptId, s.id)).orderBy(desc(scriptRevisions.createdAt)).limit(1);
    return Response.json({ error: `Документ изменён: ${last?.userName ?? "другой участник"}`, conflict: true, version: s.version }, { status: 409 });
  }
  const content = b.content !== undefined ? cleanHtml(b.content) : s.content;
  const changedContent = content !== s.content;
  const patch = {
    title: b.title ?? s.title,
    content,
    tags: b.tags ?? s.tags,
    folderId: b.folderId === undefined ? s.folderId : b.folderId,
  };
  const changedMeta = patch.title !== s.title || JSON.stringify(patch.tags) !== JSON.stringify(s.tags) || patch.folderId !== s.folderId;
  if (!changedContent && !changedMeta) return { version: s.version, updatedAt: s.updatedAt, unchanged: true };
  const version = s.version + 1;
  const [n] = await db.update(scripts).set({ ...patch, version, updatedAt: new Date() }).where(eq(scripts.id, s.id)).returning();
  if (changedContent || b.summary) {
    const diff = content.length - s.content.length;
    const summary = b.summary || (changedContent ? `${diff >= 0 ? "+" : ""}${diff} символов` : "Изменены метаданные");
    const [last] = await db.select().from(scriptRevisions).where(eq(scriptRevisions.scriptId, s.id)).orderBy(desc(scriptRevisions.createdAt)).limit(1);
    if (!b.summary && last && last.userId === user.id && Date.now() - last.createdAt.getTime() < 120_000) {
      await db.update(scriptRevisions).set({ content, version, summary, createdAt: new Date() }).where(eq(scriptRevisions.id, last.id));
    } else {
      await db.insert(scriptRevisions).values({ scriptId: s.id, userId: user.id, userName: user.nickname, summary, content, version });
    }
  }
  return { version: n.version, updatedAt: n.updatedAt };
});

export const DELETE = route<{ id: string; sid: string }>(async (_req, { params }) => {
  const user = await requireUser();
  const teamId = num(params.id);
  await requireTeamRole(user, teamId, ["captain", "editor"]);
  const s = await load(teamId, num(params.sid));
  await db.delete(scriptRevisions).where(eq(scriptRevisions.scriptId, s.id));
  await db.delete(scripts).where(eq(scripts.id, s.id));
  return { ok: true };
});
