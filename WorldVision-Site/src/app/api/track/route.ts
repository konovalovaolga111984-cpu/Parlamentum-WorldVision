import { z } from "zod";
import { db } from "@/db";
import { visits } from "@/db/schema";
import { parse, rateLimit, route } from "@/lib/api";

export const POST = route(async (req) => {
  rateLimit(req, "track", 120, 60_000);
  const { path } = await parse(req, z.object({ path: z.string().max(200) }));
  const h = req.headers;
  let country = h.get("x-vercel-ip-country") || h.get("cf-ipcountry");
  if (!country) {
    const m = (h.get("accept-language") || "").match(/-([A-Z]{2})/);
    country = m ? m[1] : null;
  }
  await db.insert(visits).values({ path, country: country?.slice(0, 2).toUpperCase() ?? null });
  return { ok: true };
});
