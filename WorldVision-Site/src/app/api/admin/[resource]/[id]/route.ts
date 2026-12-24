import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { events, news, notifications, reports, scriptRevisions, scripts, standings, teamMembers, teams, users } from "@/db/schema";
import { ApiError, num, parse, route } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { currentSeason } from "@/lib/queries";
import { ADMIN_ACCESS } from "@/lib/admin";

export const PATCH = route<{ resource: string; id: string }>(async (req, { params }) => {
  const r = params.resource;
  if (!ADMIN_ACCESS[r]) throw new ApiError(404, "Неизвестный ресурс");
  await requireRole(ADMIN_ACCESS[r]);
  const id = num(params.id);
  switch (r) {
    case "teams": {
      const b = await parse(req, z.object({ status: z.enum(["pending", "active", "blocked"]).optional(), active: z.boolean().optional() }));
      const [t] = await db.update(teams).set(b).where(eq(teams.id, id)).returning();
      if (!t) throw new ApiError(404, "Команда не найдена");
      if (b.status === "active") {
        const s = await currentSeason();
        if (s) {
          const [has] = await db.select().from(standings).where(and(eq(standings.seasonId, s.id), eq(standings.teamId, id))).limit(1);
          if (!has) await db.insert(standings).values({ seasonId: s.id, teamId: id, history: [0] });
        }
      }
      if (b.status && t.captainId) {
        await db.insert(notifications).values({
          userId: t.captainId,
          title: b.status === "active" ? `Команда «${t.name}» одобрена 🎉` : b.status === "blocked" ? `Команда «${t.name}» заблокирована` : `Статус команды «${t.name}» изменён`,
          body: b.status === "active" ? "Теперь вы участвуете в рейтинге и можете готовить номер." : "Свяжитесь с организаторами для уточнения причин.",
          link: "/dashboard",
        });
      }
      return { item: t };
    }
    case "standings": {
      const b = await parse(
        req,
        z.object({
          points: z.number().int().min(0).max(100000).optional(),
          wins: z.number().int().min(0).max(1000).optional(),
          participations: z.number().int().min(0).max(1000).optional(),
          trend: z.number().int().min(-50).max(50).optional(),
          level: z.number().int().min(1).max(5).optional(),
        }),
      );
      const [s] = await db.update(standings).set(b).where(eq(standings.id, id)).returning();
      return { item: s };
    }
    case "events": {
      const b = await parse(
        req,
        z.object({
          title: z.string().trim().min(3).max(120).optional(),
          description: z.string().max(1000).optional(),
          type: z.enum(["registration", "semifinal", "grand_final", "awards", "afterparty"]).optional(),
          startsAt: z.coerce.date().optional(),
          endsAt: z.coerce.date().nullable().optional(),
          streamUrl: z.string().max(300).nullable().optional(),
          chatUrl: z.string().max(300).nullable().optional(),
          teamIds: z.array(z.number().int()).optional(),
          votingOpen: z.boolean().optional(),
          votingMinutes: z.number().int().min(1).max(1440).optional(),
        }),
      );
      const { votingMinutes, ...rest } = b;
      const patch: Partial<typeof events.$inferInsert> = { ...rest };
      if (b.votingOpen === true) patch.votingEndsAt = new Date(Date.now() + (votingMinutes ?? 120) * 60_000);
      if (b.votingOpen === false) patch.votingEndsAt = new Date();
      const [e] = await db.update(events).set(patch).where(eq(events.id, id)).returning();
      return { item: e };
    }
    case "reports": {
      const b = await parse(req, z.object({ status: z.enum(["open", "resolved"]) }));
      const [x] = await db.update(reports).set(b).where(eq(reports.id, id)).returning();
      return { item: x };
    }
    case "users": {
      const me = await requireRole(["admin"]);
      const b = await parse(req, z.object({ role: z.enum(["viewer", "captain", "editor", "performer", "moderator", "admin"]) }));
      if (me.id === id && b.role !== "admin") throw new ApiError(400, "Нельзя понизить собственную роль");
      const [x] = await db.update(users).set(b).where(eq(users.id, id)).returning({ id: users.id, role: users.role });
      return { item: x };
    }
  }
  throw new ApiError(400, "Операция не поддерживается");
});

export const DELETE = route<{ resource: string; id: string }>(async (_req, { params }) => {
  const r = params.resource;
  if (!["events", "scripts", "news", "teams"].includes(r)) throw new ApiError(400, "Удаление недоступно");
  await requireRole(ADMIN_ACCESS[r]);
  const id = num(params.id);
  if (r === "events") await db.delete(events).where(eq(events.id, id));
  if (r === "news") await db.delete(news).where(eq(news.id, id));
  if (r === "scripts") {
    await db.delete(scriptRevisions).where(eq(scriptRevisions.scriptId, id));
    await db.delete(scripts).where(eq(scripts.id, id));
  }
  if (r === "teams") {
    await requireRole(["admin"]);
    await db.delete(standings).where(eq(standings.teamId, id));
    await db.delete(teamMembers).where(eq(teamMembers.teamId, id));
    await db.delete(teams).where(eq(teams.id, id));
  }
  return { ok: true };
});
