"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "@/lib/client";
import { useAuth, useI18n } from "@/components/Providers";
import CountrySelect from "@/components/CountrySelect";
import { Alert, Container, CountryLabel, PageHero, Spinner } from "@/components/ui";
import { CONTINENT_OF } from "@/lib/countries";

const empty = {
  name: "", countryCode: "", captainEmail: "", discord: "", description: "",
  captain: "", editor1: "", editor2: "", performer1: "", performer2: "",
};
type F = typeof empty;

export default function RegisterPage() {
  const { t } = useI18n();
  const { user, loading } = useAuth();
  const [step, setStep] = useState(1);
  const [f, setF] = useState<F>(empty);
  const [nameOk, setNameOk] = useState<boolean | null>(null);
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ id: number; name: string } | null>(null);

  useEffect(() => {
    if (user) setF((p) => ({ ...p, captainEmail: p.captainEmail || user.email, captain: p.captain || user.nickname, countryCode: p.countryCode || user.countryCode || "" }));
  }, [user]);

  const set = (k: keyof F) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    if (k === "name") setNameOk(null);
  };

  async function checkName() {
    if (f.name.trim().length < 3) return;
    const r = await api<{ available: boolean }>(`/api/teams?checkName=${encodeURIComponent(f.name.trim())}`);
    setNameOk(r.available);
    return r.available;
  }

  async function next() {
    setErr("");
    if (step === 1) {
      if (f.name.trim().length < 3) return setErr("Название команды: минимум 3 символа");
      if (!f.countryCode) return setErr("Выберите страну представления");
      if (!/^\S+@\S+\.\S+$/.test(f.captainEmail)) return setErr("Укажите корректный email капитана");
      const ok = await checkName();
      if (!ok) return setErr("Команда с таким названием уже существует");
    }
    if (step === 2) {
      const nicks = [f.captain, f.editor1, f.editor2, f.performer1, f.performer2].map((x) => x.trim()).filter(Boolean);
      if ([f.captain, f.editor1, f.editor2, f.performer1].some((x) => x.trim().length < 2)) return setErr("Заполните никнеймы командира, двух редакторов и первого презентера (мин. 2 символа)");
      if (new Set(nicks.map((n) => n.toLowerCase())).size !== nicks.length) return setErr("Никнеймы должны быть уникальными");
    }
    setStep(step + 1);
  }

  async function submit() {
    setErr("");
    if (!agree) return setErr("Необходимо согласиться с правилами");
    setBusy(true);
    try {
      const r = await api<{ team: { id: number; name: string } }>("/api/teams", { body: f });
      setDone(r.team);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const members: [string, string, string, boolean][] = [
    ["captain", "👑 Командир (Captain)", "Никнейм командира", true],
    ["editor1", "✍️ Редактор 1 (Editor)", "Никнейм редактора", true],
    ["editor2", "✍️ Редактор 2 (Editor)", "Никнейм редактора", true],
    ["performer1", "🎤 Презентер 1 (Performer)", "Никнейм презентера", true],
    ["performer2", "🎤 Презентер 2 (Performer, опционально)", "Никнейм презентера", false],
  ];

  return (
    <>
      <PageHero title={t("reg.title")} sub="Три простых шага — и ваша команда в игре. Заявки проверяются модераторами в течение 48 часов." />
      <Container className="max-w-3xl">
        {loading ? (
          <Spinner />
        ) : !user ? (
          <div className="card space-y-4 p-8 text-center">
            <div className="text-5xl">🔐</div>
            <h2 className="text-xl font-extrabold">Сначала войдите в аккаунт</h2>
            <p className="text-muted">Капитан регистрирует команду со своего аккаунта WorldVision.</p>
            <Link href="/login?next=/register" className="btn btn-primary">Войти или создать аккаунт</Link>
          </div>
        ) : done ? (
          <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="card p-8 text-center">
            <div className="text-6xl">🎉</div>
            <h2 className="mt-3 text-2xl font-extrabold">Команда «{done.name}» зарегистрирована!</h2>
            <p className="mt-2 text-muted">Статус: на проверке. Мы уведомим вас, когда модераторы одобрят заявку.</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href="/dashboard" className="btn btn-primary">Перейти в кабинет</Link>
              <Link href={`/team/${done.id}/scripts`} className="btn btn-ghost">Открыть редактор выступлений</Link>
            </div>
          </motion.div>
        ) : (
          <div className="card p-5 sm:p-8">
            <ol className="mb-8 grid grid-cols-3 gap-2">
              {["Команда", "Состав", "Подтверждение"].map((l, i) => (
                <li key={l} className="text-center">
                  <div className={`mx-auto mb-1 grid h-9 w-9 place-items-center rounded-full text-sm font-bold transition ${step > i + 1 ? "bg-emerald-500 text-white" : step === i + 1 ? "bg-brand text-white dark:bg-gold dark:text-brand" : "bg-soft text-muted"}`}>
                    {step > i + 1 ? "✓" : i + 1}
                  </div>
                  <div className={`text-xs font-semibold ${step === i + 1 ? "text-ink" : "text-muted"}`}>{l}</div>
                </li>
              ))}
            </ol>

            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }} className="space-y-4">
                {step === 1 && (
                  <>
                    <div>
                      <label className="label">Название команды *</label>
                      <input className="input" value={f.name} onChange={set("name")} onBlur={checkName} maxLength={40} placeholder="Например, Aurora Borealis" />
                      {nameOk === true && <p className="mt-1 text-xs font-semibold text-emerald-500">✓ Название свободно</p>}
                      {nameOk === false && <p className="mt-1 text-xs font-semibold text-red-500">✗ Название уже занято</p>}
                    </div>
                    <div>
                      <label className="label">Страна представления *</label>
                      <CountrySelect value={f.countryCode} onChange={(c) => setF((p) => ({ ...p, countryCode: c }))} />
                    </div>
                    <div>
                      <label className="label">Континент (заполняется автоматически)</label>
                      <input className="input" readOnly disabled value={f.countryCode ? t(`cont.${CONTINENT_OF[f.countryCode]}`) : "—"} />
                    </div>
                    <div>
                      <label className="label">Email капитана *</label>
                      <input className="input" type="email" value={f.captainEmail} onChange={set("captainEmail")} />
                    </div>
                    <div>
                      <label className="label">Discord-сервер команды (опционально)</label>
                      <input className="input" value={f.discord} onChange={set("discord")} placeholder="https://discord.gg/…" />
                    </div>
                    <div>
                      <label className="label">Краткое описание (опционально)</label>
                      <textarea className="input" rows={2} maxLength={300} value={f.description} onChange={set("description")} />
                    </div>
                  </>
                )}
                {step === 2 && (
                  <>
                    <Alert>Состав: до 5 человек. Остальных участников можно будет пригласить по ссылке в кабинете капитана.</Alert>
                    {members.map(([k, label, ph, req]) => (
                      <div key={k}>
                        <label className="label">{label}{req ? " *" : ""}</label>
                        <input className="input" value={f[k as keyof F]} onChange={set(k as keyof F)} placeholder={ph} maxLength={24} />
                        {k === "captain" && <p className="mt-1 text-xs text-muted">Email командира: {f.captainEmail}</p>}
                      </div>
                    ))}
                  </>
                )}
                {step === 3 && (
                  <>
                    <div className="rounded-2xl bg-soft p-4 text-sm">
                      <div className="text-lg font-extrabold">{f.name}</div>
                      <CountryLabel code={f.countryCode} className="mt-1" /> · {t(`cont.${CONTINENT_OF[f.countryCode]}`)}
                      <div className="mt-2 text-muted">Капитан: {f.captainEmail}{f.discord ? ` · Discord: ${f.discord}` : ""}</div>
                      <ul className="mt-3 grid gap-1 sm:grid-cols-2">
                        {members.filter(([k]) => f[k as keyof F]).map(([k, label]) => (
                          <li key={k}><span className="text-muted">{label.split(" (")[0]}:</span> <b>{f[k as keyof F]}</b></li>
                        ))}
                      </ul>
                    </div>
                    <label className="flex cursor-pointer items-start gap-3 text-sm">
                      <input type="checkbox" className="mt-1 h-5 w-5 accent-[#1a237e]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                      <span>Я ознакомился(-ась) с <Link href="/rules" target="_blank" className="font-semibold text-ink underline">правилами WorldVision</Link> и кодексом Fair Play и согласен(-на) их соблюдать.</span>
                    </label>
                  </>
                )}
                {err && <Alert kind="error">{err}</Alert>}
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 flex justify-between gap-3">
              <button className="btn btn-ghost" disabled={step === 1} onClick={() => { setStep(step - 1); setErr(""); }}>← {t("common.back")}</button>
              {step < 3 ? (
                <button className="btn btn-primary" onClick={next}>{t("common.next")} →</button>
              ) : (
                <button className="btn btn-gold" onClick={submit} disabled={busy}>{busy ? "Отправка…" : "🎤 Зарегистрировать команду"}</button>
              )}
            </div>
          </div>
        )}
      </Container>
    </>
  );
}
