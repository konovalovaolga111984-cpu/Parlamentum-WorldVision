"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { motion } from "framer-motion";
import { api } from "@/lib/client";
import { useAuth, useI18n } from "@/components/Providers";
import { Alert, Container, CountryLabel, PageHero, ShareButtons, Spinner, TeamAvatar, useCountdown } from "@/components/ui";

type Finalist = { id: number; name: string; countryCode: string; description: string | null; performance: string | null };
type Data = {
  event: { id: number; title: string; description: string; votingEndsAt: string | null } | null;
  open: boolean;
  finalists: Finalist[];
  myVote: number | null;
  ownCountries: string[];
  results: { teamId: number; votes: number; percent: number }[] | null;
  total: number;
};

export default function VotePage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [d, setD] = useState<Data | null>(null);
  const [pick, setPick] = useState<Finalist | null>(null);
  const [captcha, setCaptcha] = useState<{ token: string; question: string } | null>(null);
  const [answer, setAnswer] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [thanks, setThanks] = useState(false);

  const load = useCallback(() => api<Data>("/api/vote").then(setD).catch(() => {}), []);
  useEffect(() => {
    load();
    const id = setInterval(load, 8000);
    return () => clearInterval(id);
  }, [load, user?.id]);

  const c = useCountdown(d?.open ? d.event?.votingEndsAt : null);
  useEffect(() => {
    if (c.ready && c.done && d?.open) load();
  }, [c.ready, c.done, d?.open, load]);

  async function openDialog(f: Finalist) {
    setPick(f);
    setErr("");
    setAnswer("");
    setCaptcha(await api("/api/captcha"));
  }
  async function confirm() {
    if (!pick || !captcha) return;
    setBusy(true);
    setErr("");
    try {
      await api("/api/vote", { body: { teamId: pick.id, captchaToken: captcha.token, captchaAnswer: answer } });
      setPick(null);
      setThanks(true);
      load();
    } catch (e) {
      setErr((e as Error).message);
      setCaptcha(await api("/api/captcha"));
      setAnswer("");
    } finally {
      setBusy(false);
    }
  }

  const res = (id: number) => d?.results?.find((r) => r.teamId === id);

  return (
    <>
      <PageHero title={`❤️ ${t("vote.title")}`} sub={d?.event ? d.event.title : undefined}>
        {d?.open && d.event?.votingEndsAt && (
          <div className="inline-flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-2 backdrop-blur">
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-accent" />
            <span className="text-sm">Голосование закончится через</span>
            <b className="text-2xl tabular-nums text-gold">
              {c.d > 0 ? `${c.d}д ` : ""}{String(c.h).padStart(2, "0")}:{String(c.m).padStart(2, "0")}:{String(c.s).padStart(2, "0")}
            </b>
          </div>
        )}
      </PageHero>
      <Container className="space-y-6">
        {!d ? (
          <Spinner />
        ) : !d.event ? (
          <Alert>Голосование откроется во время гранд-финала. Следите за <Link href="/schedule" className="underline">расписанием</Link>.</Alert>
        ) : (
          <>
            {d.open ? (
              <Alert>
                Голосование открыто! Один голос на аккаунт. {!user && <><Link href="/login?next=/vote" className="font-bold underline">Войдите</Link>, чтобы проголосовать.</>}
                {d.myVote && " ✅ Ваш голос принят — спасибо!"} Проценты появятся после закрытия голосования.
              </Alert>
            ) : (
              <Alert kind="success">Голосование завершено. Итоги — ниже (всего голосов: {d.total}). Результаты обновляются в реальном времени.</Alert>
            )}
            {thanks && <Alert kind="success">🎉 Спасибо за ваш голос!</Alert>}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {d.finalists.map((f, i) => {
                const r = res(f.id);
                const mine = d.myVote === f.id;
                const own = d.ownCountries.includes(f.countryCode);
                return (
                  <motion.div key={f.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className={`card relative flex flex-col overflow-hidden ${mine ? "ring-4 ring-accent" : ""}`}>
                    <div className="hero-bg relative grid h-28 place-items-center">
                      <div className="stars absolute inset-0" />
                      <TeamAvatar name={f.name} size={72} />
                      <span className="absolute right-2 top-2 text-2xl">{r && d.results ? ["🥇", "🥈", "🥉"][d.results.indexOf(r)] ?? "" : ""}</span>
                    </div>
                    <div className="flex flex-1 flex-col gap-2 p-4">
                      <CountryLabel code={f.countryCode} className="text-sm text-muted" />
                      <div className="text-lg font-extrabold leading-tight">{f.name}</div>
                      {f.performance && <div className="text-sm font-semibold text-ink">🎭 «{f.performance}»</div>}
                      <p className="line-clamp-3 flex-1 text-xs text-muted">{f.description}</p>
                      {r && (
                        <div>
                          <div className="flex justify-between text-sm font-bold"><span>{r.percent}%</span><span className="text-muted">{r.votes} гол.</span></div>
                          <div className="h-2 overflow-hidden rounded-full bg-soft"><motion.div className="h-full bg-gradient-to-r from-brand to-gold" initial={{ width: 0 }} animate={{ width: `${r.percent}%` }} /></div>
                        </div>
                      )}
                      {d.open && (
                        user ? (
                          <button className={`btn w-full ${mine ? "btn-gold" : "btn-accent"}`} disabled={!!d.myVote || own} title={own ? "Нельзя голосовать за свою страну" : ""} onClick={() => openDialog(f)}>
                            {mine ? "✓ Ваш выбор" : own ? "Ваша страна" : `❤️ ${t("vote.btn")}`}
                          </button>
                        ) : (
                          <Link href="/login?next=/vote" className="btn btn-accent w-full">❤️ Войти и голосовать</Link>
                        )
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
            <ShareButtons path="/vote" text={`Голосуй за любимую команду на Parlamentum WorldVision!`} />
          </>
        )}
      </Container>

      <Dialog open={!!pick} onClose={() => setPick(null)} className="relative z-[80]">
        <DialogBackdrop className="fixed inset-0 bg-black/60" />
        <div className="fixed inset-0 grid place-items-center p-4">
          <DialogPanel className="card w-full max-w-sm p-6">
            <DialogTitle className="text-xl font-extrabold">Подтвердите голос</DialogTitle>
            {pick && <p className="mt-2 text-sm">Вы голосуете за <b>{pick.name}</b>. Изменить выбор будет нельзя.</p>}
            <div className="mt-4 rounded-xl bg-soft p-3">
              <label className="label">🤖 Защита от ботов: {captcha?.question ?? "…"}</label>
              <input className="input" inputMode="numeric" value={answer} onChange={(e) => setAnswer(e.target.value)} onKeyDown={(e) => e.key === "Enter" && confirm()} autoFocus />
            </div>
            {err && <div className="mt-3"><Alert kind="error">{err}</Alert></div>}
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn btn-ghost" onClick={() => setPick(null)}>Отмена</button>
              <button className="btn btn-accent" disabled={busy || !answer} onClick={confirm}>{busy ? "…" : "❤️ Подтвердить"}</button>
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </>
  );
}
