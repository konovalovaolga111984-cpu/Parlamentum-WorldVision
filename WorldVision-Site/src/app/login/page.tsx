"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { api } from "@/lib/client";
import { useAuth, useI18n } from "@/components/Providers";
import { Alert, Logo } from "@/components/ui";

type Mode = "login" | "signup" | "forgot";

const DEMOS = [
  ["Админ", "admin@worldvision.test", "admin123"],
  ["Модератор", "moderator@worldvision.test", "moderator123"],
  ["Капитан", "captain@worldvision.test", "captain123"],
  ["Редактор", "editor@worldvision.test", "editor123"],
  ["Презентер", "performer@worldvision.test", "performer123"],
  ["Зритель", "viewer@worldvision.test", "viewer123"],
];

export default function LoginPage() {
  const { t } = useI18n();
  const { refresh } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [oauth, setOauth] = useState<"discord" | "google" | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const nextUrl = () => (typeof window !== "undefined" ? new URLSearchParams(location.search).get("next") : null) || "/dashboard";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      if (mode === "forgot") {
        const r = await api<{ message: string; devLink?: string }>("/api/auth/forgot", { body: { email } });
        setMsg(r.message + (r.devLink ? ` (демо-режим: ${r.devLink})` : ""));
        if (r.devLink) setTimeout(() => router.push(r.devLink!), 1500);
      } else if (oauth) {
        await api("/api/auth/oauth", { body: { provider: oauth, nickname } });
        await refresh();
        router.push(nextUrl());
      } else {
        await api(mode === "login" ? "/api/auth/login" : "/api/auth/register", { body: mode === "login" ? { email, password } : { email, password, nickname } });
        await refresh();
        router.push(nextUrl());
      }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 lg:grid-cols-2">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card p-6 sm:p-8">
        <Logo size={44} />
        <h1 className="mt-4 text-2xl font-extrabold">{mode === "login" ? "Вход в WorldVision" : mode === "signup" ? "Создать аккаунт" : "Восстановление пароля"}</h1>
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-soft p-1">
          {(["login", "signup"] as const).map((m) => (
            <button key={m} onClick={() => { setMode(m); setOauth(null); setErr(""); }} className={`rounded-lg py-2 text-sm font-semibold ${mode === m ? "bg-card shadow" : "text-muted"}`}>
              {m === "login" ? t("nav.login") : "Регистрация"}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="mt-5 space-y-4">
          {(mode === "signup" || oauth) && (
            <div>
              <label className="label">Никнейм</label>
              <input className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} required minLength={2} maxLength={24} />
            </div>
          )}
          {!oauth && (
            <div>
              <label className="label">{t("auth.email")}</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </div>
          )}
          {mode !== "forgot" && !oauth && (
            <div>
              <label className="label">{t("auth.password")}</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === "signup" ? 6 : 1} autoComplete={mode === "login" ? "current-password" : "new-password"} />
            </div>
          )}
          {err && <Alert kind="error">{err}</Alert>}
          {msg && <Alert kind="success">{msg}</Alert>}
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy ? "…" : mode === "forgot" ? "Отправить ссылку" : oauth ? `Продолжить через ${oauth === "discord" ? "Discord" : "Google"}` : mode === "login" ? t("nav.login") : "Создать аккаунт"}
          </button>
          {mode === "login" && (
            <button type="button" className="w-full text-center text-sm text-muted hover:text-ink" onClick={() => { setMode("forgot"); setErr(""); }}>
              Забыли пароль?
            </button>
          )}
          {mode === "forgot" && (
            <button type="button" className="w-full text-center text-sm text-muted hover:text-ink" onClick={() => setMode("login")}>
              ← Вернуться ко входу
            </button>
          )}
        </form>
        {mode !== "forgot" && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-line" /> или <span className="h-px flex-1 bg-line" /></div>
            <div className="grid grid-cols-2 gap-3">
              <button className="btn text-white" style={{ background: "#5865f2" }} onClick={() => { setOauth("discord"); setMode("signup"); }}>Discord</button>
              <button className="btn btn-ghost" onClick={() => { setOauth("google"); setMode("signup"); }}>Google</button>
            </div>
            <p className="mt-2 text-xs text-muted">Вход через Discord/Google работает в демо-режиме (без внешнего OAuth-провайдера).</p>
          </>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="hero-bg relative overflow-hidden rounded-[1.25rem] p-6 text-white sm:p-8">
        <div className="stars absolute inset-0" />
        <div className="relative">
          <h2 className="text-xl font-extrabold">🎭 Демо-аккаунты</h2>
          <p className="mt-1 text-sm text-white/75">Нажмите, чтобы подставить данные и посмотреть платформу глазами разных ролей.</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {DEMOS.map(([n, e, p]) => (
              <button key={e} onClick={() => { setMode("login"); setOauth(null); setEmail(e); setPassword(p); }} className="rounded-xl border border-white/20 bg-white/10 p-3 text-left text-sm hover:bg-white/20">
                <b className="text-gold">{n}</b>
                <div className="truncate text-xs text-white/70">{e}</div>
              </button>
            ))}
          </div>
          <p className="mt-4 text-xs text-white/60">Роли: Капитан · Редактор · Презентер · Зритель · Модератор · Админ.</p>
        </div>
      </motion.div>
    </div>
  );
}
