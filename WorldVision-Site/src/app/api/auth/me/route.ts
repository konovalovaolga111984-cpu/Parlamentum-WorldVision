import { route } from "@/lib/api";
import { getUser, publicUser } from "@/lib/auth";
import { getMemberships } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  const u = await getUser();
  if (!u) return { user: null, memberships: [] };
  return { user: publicUser(u), memberships: await getMemberships(u.id) };
});
