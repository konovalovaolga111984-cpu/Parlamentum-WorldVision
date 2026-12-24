/** Клиентские помощники: fetch-обёртка и форматирование. */
export async function api<T = unknown>(
  url: string,
  opts: { method?: string; body?: unknown } = {},
): Promise<T> {
  const res = await fetch(url, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers: opts.body ? { "content-type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* empty */
  }
  if (!res.ok) {
    const msg = (data as { error?: string } | null)?.error || `Ошибка ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export function fmtDate(iso: string | Date, locale: string, opts?: Intl.DateTimeFormatOptions) {
  const loc = locale === "zh" ? "zh-CN" : locale;
  return new Intl.DateTimeFormat(loc, opts ?? { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

export function userTz() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

export const EVENT_TYPES: Record<string, { icon: string; label: string; color: string }> = {
  registration: { icon: "📝", label: "Регистрация открыта", color: "#3f51b5" },
  semifinal: { icon: "🎭", label: "Полуфинал", color: "#8e24aa" },
  grand_final: { icon: "🌟", label: "Гранд-финал", color: "#f9a825" },
  awards: { icon: "🏆", label: "Церемония награждения", color: "#ef6c00" },
  afterparty: { icon: "🎉", label: "After-party", color: "#ff4081" },
};

export const ROLE_LABELS: Record<string, string> = {
  captain: "Командир",
  editor: "Редактор",
  performer: "Презентер",
  viewer: "Зритель",
  moderator: "Модератор",
  admin: "Админ",
};

export type TeamLite = {
  id: number;
  name: string;
  countryCode: string;
  continent: string;
};
