"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { detectLocale, translate, type Locale } from "@/lib/dict";
import { countryName } from "@/lib/countries";
import { api } from "@/lib/client";

/* ---------- I18n ---------- */
type I18n = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string) => string;
  country: (code: string) => string;
};
const I18nCtx = createContext<I18n>({ locale: "ru", setLocale: () => {}, t: (k) => k, country: (c) => c });
export const useI18n = () => useContext(I18nCtx);

/* ---------- Auth ---------- */
export type Membership = { teamId: number; teamName: string; role: string; countryCode: string; status: string };
export type AuthUser = {
  id: number;
  email: string;
  nickname: string;
  role: string;
  provider: string;
  countryCode: string | null;
  bio: string | null;
};
type Auth = {
  user: AuthUser | null;
  memberships: Membership[];
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};
const AuthCtx = createContext<Auth>({ user: null, memberships: [], loading: true, refresh: async () => {}, logout: async () => {} });
export const useAuth = () => useContext(AuthCtx);

export default function Providers({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ru");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();

  useEffect(() => {
    setLocaleState(detectLocale());
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    localStorage.setItem("wv_locale", l);
    setLocaleState(l);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const r = await api<{ user: AuthUser | null; memberships: Membership[] }>("/api/auth/me");
      setUser(r.user);
      setMemberships(r.memberships);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST", body: {} });
    setUser(null);
    setMemberships([]);
  }, []);

  // анонимная статистика посещаемости
  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    api("/api/track", { body: { path: pathname } }).catch(() => {});
  }, [pathname]);

  // PWA service worker
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);

  const i18n = useMemo<I18n>(
    () => ({
      locale,
      setLocale,
      t: (key) => translate(locale, key),
      country: (code) => countryName(code, locale === "zh" ? "zh-CN" : locale),
    }),
    [locale, setLocale],
  );
  const auth = useMemo(() => ({ user, memberships, loading, refresh, logout }), [user, memberships, loading, refresh, logout]);

  return (
    <I18nCtx.Provider value={i18n}>
      <AuthCtx.Provider value={auth}>{children}</AuthCtx.Provider>
    </I18nCtx.Provider>
  );
}
