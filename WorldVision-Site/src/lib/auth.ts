import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users, teams, teamMembers } from "@/db/schema";
import { ApiError } from "@/lib/errors";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "dev-only-secret-change-me-parlamentum-worldvision",
);
export const COOKIE = "wv_session";

export async function createSession(userId: number) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export type SessionUser = typeof users.$inferSelect;

export async function getUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    const id = Number(payload.sub);
    if (!id) return null;
    const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return u ?? null;
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const u = await getUser();
  if (!u) throw new ApiError(401, "Требуется авторизация");
  return u;
}

export async function requireRole(roles: string[]): Promise<SessionUser> {
  const u = await requireUser();
  if (!roles.includes(u.role)) throw new ApiError(403, "Недостаточно прав");
  return u;
}

export function publicUser(u: SessionUser) {
  const { passwordHash: _ph, ...rest } = u;
  void _ph;
  return rest;
}

export type TeamRole = "captain" | "editor" | "performer" | "staff";

/** Роль пользователя в команде (staff = админ/модератор). */
export async function teamRole(user: SessionUser, teamId: number): Promise<TeamRole | null> {
  const [m] = await db
    .select()
    .from(teamMembers)
    .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, user.id)))
    .limit(1);
  if (m) return m.role as TeamRole;
  const [t] = await db.select().from(teams).where(eq(teams.id, teamId)).limit(1);
  if (t?.captainId === user.id) return "captain";
  if (user.role === "admin" || user.role === "moderator") return "staff";
  return null;
}

export async function requireTeamRole(
  user: SessionUser,
  teamId: number,
  allowed: TeamRole[],
): Promise<TeamRole> {
  const r = await teamRole(user, teamId);
  if (!r) throw new ApiError(403, "Вы не состоите в этой команде");
  if (r === "staff" ? !allowed.includes("captain") : !allowed.includes(r))
    throw new ApiError(403, "Недостаточно прав для этого действия");
  return r;
}
