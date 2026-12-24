"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { api, EVENT_TYPES, fmtDate, userTz } from "@/lib/client";
import { useAuth, useI18n } from "@/components/Providers";
import { Alert, Container, Flag, PageHero, ShareButtons, Spinner, useCountdown } from "@/components/ui";

type Ev = {
  id: number;
  type: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string | null;
  streamUrl: string | null;
  chatUrl: string | null;
  votingOpen: boolean;
  teams: { id: number; name: string; countryCode: string }[];
  reminder: number[] | null;
};

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function EventDialog({ ev, onClose, onChange }: { ev: Ev; onClose: () => void; onChange: (e: Ev) => void }) {
  const { locale } = useI18n();
  const { user } = useAuth();
  const c = useCountdown(ev.startsAt);
  const [hours, setHours] = useState<number[]>(ev.reminder ?? [24, 1]);
  const [msg, setMsg] = useState("");
  const tp = EVENT_TYPES[ev.type];
  const past = new Date(ev.endsAt ?? ev.startsAt) < new Date();
  const live = new Date(ev.startsAt) <= new Date() && !past;

  async function remind(h: number[]) {
    setMsg("");
    try {
      await api(`/api/events/${ev.id}/remind`, { body: { hours: h } });
      onChange({ ...ev, reminder: h.length ? h : null });
      setMsg(h.length ? "🔔 Напоминание включено" : "Напоминание отключено");
      if (h.length && typeof Notification !== "undefined" && Notification.permission === "default") Notification.requestPermission();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <Dialog open onClose={onClose} className="relative z-[80]">
      <DialogBackdrop className="fixed inset-0 bg-black/60" />
      <div className="fixed inset-0 flex items-end justify-center overflow-y-auto p-0 sm:items-center sm:p-4">
        <DialogPanel className="card max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-b-none p-5 sm:rounded-b-[1.25rem] sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="badge" style={{ background: `${tp?.color}22`, color: tp?.color }}>{tp?.icon} {tp?.label}</span>
              {live && <span className="badge ml-2 !bg-accent !text-white">● LIVE</span>}
              <DialogTitle className="mt-2 text-2xl font-extrabold">{ev.title}</DialogTitle>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={onClose}>✕</button>
          </div>
          <div className="mt-4 space-y-1 rounded-xl bg-soft p-3 text-sm">
            <div>🕒 <b>{fmtDate(ev.startsAt, locale, { dateStyle: "full", timeStyle: "short" })}</b> <span className="text-muted">({userTz()})</span></div>
            <div className="text-xs text-muted">UTC: {new Date(ev.startsAt).toISOString().replace("T", " ").slice(0, 16)}</div>
            {!past && !live && c.ready && <div className="font-semibold text-ink">Через {c.d} дн. {c.h} ч. {c.m} мин.</div>}
            {past && <div className="text-muted">Событие завершено</div>}
          </div>
          <p className="mt-4 text-sm leading-relaxed">{ev.description}</p>
          {ev.teams.length > 0 && (
            <div className="mt-4">
              <b className="text-sm">Участвующие команды ({ev.teams.length})</b>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ev.teams.map((tm) => <span key={tm.id} className="badge !text-fg"><Flag code={tm.countryCode} /> {tm.name}</span>)}
              </div>
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {ev.streamUrl && <a href={ev.streamUrl} target="_blank" rel="noopener noreferrer" className="btn btn-accent btn-sm">📺 Трансляция</a>}
            {ev.chatUrl && <a href={ev.chatUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">💬 Чат</a>}
            {ev.votingOpen && <Link href="/vote" className="btn btn-gold btn-sm">❤️ Голосовать</Link>}
          </div>
          {!past && (
            <div className="mt-5 rounded-xl border border-line p-3">
              <b className="text-sm">🔔 Напомнить мне</b>
              {user ? (
                <>
                  <div className="mt-2 flex flex-wrap gap-3 text-sm">
                    {[48, 24, 1].map((h) => (
                      <label key={h} className="flex cursor-pointer items-center gap-1.5">
                        <input type="checkbox" className="h-4 w-4 accent-[#1a237e]" checked={hours.includes(h)} onChange={() => setHours(hours.includes(h) ? hours.filter((x) => x !== h) : [...hours, h])} /> за {h} ч
                      </label>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button className="btn btn-primary btn-sm" onClick={() => remind(hours)}>{ev.reminder ? "Обновить" : "Напомнить"}</button>
                    {ev.reminder && <button className="btn btn-ghost btn-sm" onClick={() => remind([])}>Отключить</button>}
                  </div>
                </>
              ) : (
                <p className="mt-1 text-sm text-muted"><Link href="/login?next=/schedule" className="underline">Войдите</Link>, чтобы получать напоминания (в браузере, email и Discord).</p>
              )}
              {msg && <div className="mt-2"><Alert>{msg}</Alert></div>}
            </div>
          )}
          <div className="mt-5"><ShareButtons path="/schedule" text={`${ev.title} — Parlamentum WorldVision`} /></div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}

export default function SchedulePage() {
  const { t, locale } = useI18n();
  const [events, setEvents] = useState<Ev[] | null>(null);
  const [view, setView] = useState<"month" | "list" | "timeline">("month");
  const [filter, setFilter] = useState<string>("all");
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [sel, setSel] = useState<Ev | null>(null);

  useEffect(() => {
    api<{ events: Ev[] }>("/api/events").then((r) => setEvents(r.events));
  }, []);

  const shown = useMemo(() => (events ?? []).filter((e) => filter === "all" || e.type === filter), [events, filter]);
  const update = (e: Ev) => {
    setEvents((p) => p && p.map((x) => (x.id === e.id ? e : x)));
    setSel(e);
  };

  const days = useMemo(() => {
    const first = new Date(month);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
    return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }, [month]);
  const byDay = useMemo(() => {
    const m: Record<string, Ev[]> = {};
    shown.forEach((e) => (m[dayKey(new Date(e.startsAt))] ??= []).push(e));
    return m;
  }, [shown]);
  const wd = useMemo(() => Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : locale, { weekday: "short" }).format(new Date(2024, 0, 1 + i))), [locale]);
  const now = new Date();
  const isPast = (e: Ev) => new Date(e.endsAt ?? e.startsAt) < now;

  return (
    <>
      <PageHero title={`📅 ${t("sch.title")}`} sub={`Все времена автоматически показаны в вашем часовом поясе: ${userTz()}`} />
      <Container className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {(["month", "list", "timeline"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`btn btn-sm ${view === v ? "btn-primary" : "btn-ghost"}`}>
              {{ month: "🗓 Месяц", list: "📋 Список", timeline: "⏳ Таймлайн" }[v]}
            </button>
          ))}
          <span className="mx-2 hidden h-6 w-px bg-line sm:block" />
          <button onClick={() => setFilter("all")} className={`btn btn-sm ${filter === "all" ? "btn-primary" : "btn-ghost"}`}>{t("common.all")}</button>
          {Object.entries(EVENT_TYPES).map(([k, v]) => (
            <button key={k} onClick={() => setFilter(k)} className={`btn btn-sm ${filter === k ? "btn-primary" : "btn-ghost"}`}>{v.icon} <span className="hidden md:inline">{v.label}</span></button>
          ))}
        </div>

        {!events ? <Spinner /> : view === "month" ? (
          <div className="card p-3 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <button className="btn btn-ghost btn-sm" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>←</button>
              <div className="text-center">
                <div className="text-lg font-extrabold capitalize">{new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : locale, { month: "long", year: "numeric" }).format(month)}</div>
                <button className="text-xs text-ink underline" onClick={() => setMonth(new Date(now.getFullYear(), now.getMonth(), 1))}>Сегодня</button>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>→</button>
            </div>
            <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line text-xs">
              {wd.map((d) => <div key={d} className="bg-soft py-2 text-center font-bold uppercase text-muted">{d}</div>)}
              {days.map((d) => {
                const list = byDay[dayKey(d)] ?? [];
                const out = d.getMonth() !== month.getMonth();
                const today = dayKey(d) === dayKey(now);
                return (
                  <div key={d.toISOString()} className={`min-h-[4.2rem] bg-card p-1 sm:min-h-24 ${out ? "opacity-40" : ""}`}>
                    <div className={`mb-1 grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${today ? "bg-accent text-white" : ""}`}>{d.getDate()}</div>
                    <div className="space-y-0.5">
                      {list.map((e) => (
                        <button key={e.id} onClick={() => setSel(e)} className="block w-full truncate rounded px-1 py-0.5 text-left text-[10px] font-semibold text-white sm:text-xs" style={{ background: EVENT_TYPES[e.type]?.color, opacity: isPast(e) ? 0.6 : 1 }} title={e.title}>
                          {EVENT_TYPES[e.type]?.icon}<span className="hidden sm:inline"> {e.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : view === "list" ? (
          <ul className="space-y-3">
            {shown.map((e) => (
              <li key={e.id}>
                <button onClick={() => setSel(e)} className={`card flex w-full items-center gap-4 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lg ${isPast(e) ? "opacity-60" : ""}`}>
                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: `${EVENT_TYPES[e.type]?.color}22` }}>{EVENT_TYPES[e.type]?.icon}</div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold">{e.title}</div>
                    <div className="text-sm text-muted">{fmtDate(e.startsAt, locale)}</div>
                  </div>
                  <span className="badge hidden sm:inline-flex">{EVENT_TYPES[e.type]?.label}</span>
                  {e.reminder && <span title="Напоминание включено">🔔</span>}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="relative mx-auto max-w-3xl pl-8 sm:pl-0">
            <div className="absolute bottom-0 left-3 top-0 w-1 rounded bg-gradient-to-b from-brand via-gold to-accent sm:left-1/2 sm:-translate-x-1/2" />
            {shown.map((e, i) => (
              <div key={e.id} className={`relative mb-6 sm:w-1/2 ${i % 2 ? "sm:ml-auto sm:pl-8" : "sm:pr-8"}`}>
                <span className="absolute -left-[1.85rem] top-5 grid h-6 w-6 place-items-center rounded-full border-4 border-card text-xs sm:left-auto sm:top-5 sm:h-7 sm:w-7" style={{ background: EVENT_TYPES[e.type]?.color, ...(i % 2 ? { left: "-0.85rem" } : { right: "-0.85rem" }) }} />
                <button onClick={() => setSel(e)} className={`card w-full p-4 text-left transition hover:shadow-lg ${isPast(e) ? "opacity-60" : ""}`}>
                  <div className="text-xs font-bold" style={{ color: EVENT_TYPES[e.type]?.color }}>{EVENT_TYPES[e.type]?.icon} {EVENT_TYPES[e.type]?.label}</div>
                  <div className="font-bold">{e.title}</div>
                  <div className="text-sm text-muted">{fmtDate(e.startsAt, locale)}</div>
                </button>
              </div>
            ))}
          </div>
        )}
      </Container>
      {sel && <EventDialog ev={sel} onClose={() => setSel(null)} onChange={update} />}
    </>
  );
}
