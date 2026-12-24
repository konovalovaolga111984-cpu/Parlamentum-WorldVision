import type { NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { ApiError } from "@/lib/errors";
import { ensureSeed } from "@/lib/seed";

export { ApiError };

type Handler<P> = (req: NextRequest, ctx: { params: P }) => Promise<unknown>;

/**
 * Обёртка для route handlers: сидирование демо-данных, JSON-ответы,
 * обработка ошибок и валидации (zod), защита от CSRF.
 * CSRF: cookie SameSite=Lax + обязательный JSON content-type для тела запросов;
 * дополнительно (CSRF_ORIGIN_CHECK=on) сверяется заголовок Origin.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function route<P = any>(fn: Handler<P>) {
  return async (req: NextRequest, ctx: { params: Promise<P> }): Promise<Response> => {
    try {
      await ensureSeed();
      if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
        if (process.env.CSRF_ORIGIN_CHECK === "on") {
          const origin = req.headers.get("origin");
          const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
          if (origin && host && new URL(origin).host !== host) throw new ApiError(403, "Недопустимый Origin");
        }
      }
      const params = (ctx?.params ? await ctx.params : {}) as P;
      const res = await fn(req, { params });
      if (res instanceof Response) return res;
      return Response.json(res ?? { ok: true });
    } catch (e) {
      if (e instanceof ApiError) return Response.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) {
        const issue = e.issues[0];
        return Response.json(
          { error: issue?.message || "Некорректные данные", field: issue?.path?.join(".") },
          { status: 400 },
        );
      }
      console.error("[api]", req.method, req.url, e);
      return Response.json({ error: "Внутренняя ошибка сервера" }, { status: 500 });
    }
  };
}

export async function parse<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  const ct = req.headers.get("content-type") || "";
  if (!ct.includes("application/json")) throw new ApiError(415, "Ожидается application/json");
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "Некорректный JSON");
  }
  return schema.parse(body);
}

export function num(v: string | undefined, name = "id"): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new ApiError(400, `Некорректный ${name}`);
  return n;
}

// Rate limiting (in-memory; в продакшене заменить на Redis)
const buckets = new Map<string, { count: number; reset: number }>();
export function clientIp(req: NextRequest) {
  return (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
}
export function rateLimit(req: NextRequest, key: string, max: number, windowMs: number) {
  const k = `${key}:${clientIp(req)}`;
  const now = Date.now();
  const b = buckets.get(k);
  if (!b || b.reset < now) {
    buckets.set(k, { count: 1, reset: now + windowMs });
    return;
  }
  b.count++;
  if (b.count > max) throw new ApiError(429, "Слишком много запросов. Попробуйте позже.");
  if (buckets.size > 5000) for (const [kk, v] of buckets) if (v.reset < now) buckets.delete(kk);
}
