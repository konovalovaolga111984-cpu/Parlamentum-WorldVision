"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, EVENT_TYPES, fmtDate } from "@/lib/client";
import { useAuth, useI18n } from "@/components/Providers";
import { Alert, Container, CountryLabel, PageHero, Spinner } from "@/components/ui";
import { BarChart, Donut } from "@/components/Charts";

function useRes<T>(name: string, enabled = true) {
  const [items, setItems] = useState<T[] | null>(null);
  const load = useCallback(() => api<{ items: T[] }>(`/api/admin/${name}`).then((r) => setItems(r.items)).catch(() => setItems([])), [name]);
  useEffect(() => {
    if (enabled) load();
  }, [load, enabled]);
  return { items, load };
}

type Overview = {
  totals: { users: number; allUsers: number; votes: number; scripts: number; openReports: number; visits14d: number };
  teamStatus: { status: string; n: number }[];
  byDay: { day: string; n: number }[];
  byCountry: { country: string | null; n: number }[];
  byPath: { path: string; n: number }[];
  byContinent: { continent: string; n: number }[];
};

function Overview() {
  const { t } = useI18n();
  const [o, setO] = useState<Overview | null>(null);
  useEffect(() => {
    api<Overview>("/api/admin/overview").then(setO);
  }, []);
  if (!o) return <Spinner />;
  const cards = [
    ["👤 Пользователи", o.totals.users],
    ["👁 Визиты (14 дн.)", o.totals.visits14d],
    ["❤️ Голоса", o.totals.votes],
    ["📝 Листовки", o.totals.scripts],
    ["🚨 Открытые обращения", o.totals.openReports],
    ["👥 Команд", o.teamStatus.reduce((s, x) => s + x.n, 0)],
  ];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        {cards.map(([l, v]) => <div key={l as string} className="card p-4"><div className="text-xs text-muted">{l}</div><div className="text-3xl font-extrabold text-ink">{v}</div></div>)}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card p-5"><h3 className="mb-3 font-extrabold">Посещаемость по дням</h3><BarChart data={o.byDay.map((d) => ({ label: d.day, value: d.n }))} /></section>
        <section className="card p-5"><h3 className="mb-3 font-extrabold">Команды по континентам</h3><Donut data={o.byContinent.map((c) => ({ label: t(`cont.${c.continent}`), value: c.n }))} /></section>
        <section className="card p-5">
          <h3 className="mb-3 font-extrabold">🌍 География посетителей</h3>
          <ul className="space-y-1.5 text-sm">{o.byCountry.map((c) => <li key={c.country ?? "?"} className="flex items-center gap-2">{c.country ? <CountryLabel code={c.country} className="flex-1" /> : <span className="flex-1">Неизвестно</span>}<b>{c.n}</b></li>)}</ul>
        </section>
        <section className="card p-5">
          <h3 className="mb-3 font-extrabold">🔥 Популярные страницы</h3>
          <ul className="space-y-1.5 text-sm">{o.byPath.map((c) => <li key={c.path} className="flex"><span className="flex-1 font-mono">{c.path}</span><b>{c.n}</b></li>)}</ul>
        </section>
      </div>
    </div>
  );
}

type TeamRow = { id: number; name: string; countryCode: string; continent: string; status: string; active: boolean; captainEmail: string; createdAt: string; members: number };
function Teams() {
  const { items, load } = useRes<TeamRow>("teams");
  const { user } = useAuth();
  const [f, setF] = useState("all");
  if (!items) return <Spinner />;
  const set = (id: number, body: object) => api(`/api/admin/teams/${id}`, { method: "PATCH", body }).then(load);
  const rows = items.filter((x) => f === "all" || x.status === f);
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        {["all", "pending", "active", "blocked"].map((s) => <button key={s} className={`btn btn-sm ${f === s ? "btn-primary" : "btn-ghost"}`} onClick={() => setF(s)}>{{ all: "Все", pending: "На проверке", active: "Активные", blocked: "Заблокированные" }[s]} ({s === "all" ? items.length : items.filter((x) => x.status === s).length})</button>)}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-soft text-left text-xs uppercase text-muted"><tr><th className="p-3">Команда</th><th>Страна</th><th>Капитан</th><th>Состав</th><th>Статус</th><th className="pr-3 text-right">Действия</th></tr></thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className="border-t border-line">
                <td className="p-3 font-bold">{t.name}</td>
                <td><CountryLabel code={t.countryCode} /></td>
                <td className="text-xs text-muted">{t.captainEmail}</td>
                <td>{t.members}</td>
                <td><span className={`badge ${t.status === "active" ? "!bg-emerald-500/15 !text-emerald-600" : t.status === "pending" ? "!bg-amber-500/15 !text-amber-600" : "!bg-red-500/15 !text-red-600"}`}>{t.status}</span>{!t.active && <span className="badge ml-1">неактивна</span>}</td>
                <td className="space-x-1 whitespace-nowrap pr-3 text-right">
                  {t.status !== "active" && <button className="btn btn-primary btn-sm" onClick={() => set(t.id, { status: "active" })}>✓ Одобрить</button>}
                  {t.status !== "blocked" && <button className="btn btn-ghost btn-sm text-red-500" onClick={() => set(t.id, { status: "blocked" })}>⛔ Блок</button>}
                  <button className="btn btn-ghost btn-sm" onClick={() => set(t.id, { active: !t.active })}>{t.active ? "Деактив." : "Активировать"}</button>
                  {user?.role === "admin" && <button className="btn btn-ghost btn-sm text-red-500" onClick={() => confirm(`Удалить «${t.name}» полностью?`) && api(`/api/admin/teams/${t.id}`, { method: "DELETE" }).then(load)}>🗑</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type St = { id: number; teamId: number; name: string; countryCode: string; points: number; wins: number; participations: number; trend: number; level: number };
function Standings() {
  const { items, load } = useRes<St>("standings");
  const [msg, setMsg] = useState("");
  if (!items) return <Spinner />;
  const save = async (id: number, k: string, v: string) => {
    try {
      await api(`/api/admin/standings/${id}`, { method: "PATCH", body: { [k]: Number(v) } });
      setMsg("Сохранено ✓");
      load();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  const Cell = ({ s, k }: { s: St; k: keyof St }) => <input type="number" defaultValue={s[k] as number} onBlur={(e) => Number(e.target.value) !== s[k] && save(s.id, k, e.target.value)} className="input !min-h-8 !w-20 !px-2 !py-1 text-center" />;
  return (
    <div>
      {msg && <div className="mb-3"><Alert kind={msg.includes("✓") ? "success" : "error"}>{msg}</Alert></div>}
      <p className="mb-2 text-sm text-muted">Редактируйте значения прямо в таблице — изменения сохраняются при потере фокуса.</p>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-soft text-left text-xs uppercase text-muted"><tr><th className="p-3">Команда</th><th>Очки</th><th>Победы</th><th>Участий</th><th>Тренд</th><th>Уровень</th></tr></thead>
          <tbody>{items.map((s) => <tr key={s.id} className="border-t border-line"><td className="p-3 font-bold"><CountryLabel code={s.countryCode} className="mr-2 [&>span:last-child]:hidden" />{s.name}</td><td><Cell s={s} k="points" /></td><td><Cell s={s} k="wins" /></td><td><Cell s={s} k="participations" /></td><td><Cell s={s} k="trend" /></td><td><Cell s={s} k="level" /></td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

type Ev = { id: number; type: string; title: string; startsAt: string; votingOpen: boolean; votingEndsAt: string | null };
function Events() {
  const { items, load } = useRes<Ev>("events");
  const [form, setForm] = useState({ type: "semifinal", title: "", description: "", startsAt: "", endsAt: "", streamUrl: "https://twitch.tv/parlamentum", top10: false });
  const [msg, setMsg] = useState("");
  const wrap = async (fn: () => Promise<unknown>, ok = "Готово ✓") => {
    try {
      await fn();
      setMsg(ok);
      load();
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  async function create(e: React.FormEvent) {
    e.preventDefault();
    wrap(async () => {
      let teamIds: number[] = [];
      if (form.top10) teamIds = (await api<{ rows: { teamId: number }[] }>("/api/leaderboard")).rows.slice(0, 10).map((r) => r.teamId);
      await api("/api/admin/events", { body: { type: form.type, title: form.title, description: form.description, startsAt: new Date(form.startsAt).toISOString(), endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null, streamUrl: form.streamUrl || null, teamIds } });
      setForm({ ...form, title: "", description: "" });
    }, "Событие создано ✓");
  }
  if (!items) return <Spinner />;
  return (
    <div className="space-y-5">
      {msg && <Alert kind={msg.includes("✓") ? "success" : "info"}>{msg}</Alert>}
      <form onSubmit={create} className="card grid gap-3 p-5 md:grid-cols-2">
        <h3 className="font-extrabold md:col-span-2">➕ Новое событие</h3>
        <div><label className="label">Тип</label><select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{Object.entries(EVENT_TYPES).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}</select></div>
        <div><label className="label">Название</label><input className="input" required minLength={3} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
        <div><label className="label">Начало (ваш часовой пояс)</label><input type="datetime-local" className="input" required value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} /></div>
        <div><label className="label">Окончание</label><input type="datetime-local" className="input" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} /></div>
        <div className="md:col-span-2"><label className="label">Описание формата</label><textarea className="input" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div><label className="label">Ссылка на трансляцию</label><input className="input" value={form.streamUrl} onChange={(e) => setForm({ ...form, streamUrl: e.target.value })} /></div>
        <label className="flex items-center gap-2 self-end text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={form.top10} onChange={(e) => setForm({ ...form, top10: e.target.checked })} /> Добавить топ-10 команд рейтинга</label>
        <button className="btn btn-primary md:col-span-2">Создать событие</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-soft text-left text-xs uppercase text-muted"><tr><th className="p-3">Событие</th><th>Дата</th><th>Голосование</th><th className="pr-3 text-right">Действия</th></tr></thead>
          <tbody>
            {items.map((e) => (
              <tr key={e.id} className="border-t border-line">
                <td className="p-3 font-semibold">{EVENT_TYPES[e.type]?.icon} {e.title}</td>
                <td className="text-xs">{fmtDate(e.startsAt, "ru")}</td>
                <td>{e.type === "grand_final" ? (e.votingOpen && e.votingEndsAt && new Date(e.votingEndsAt) > new Date() ? <button className="btn btn-danger btn-sm" onClick={() => wrap(() => api(`/api/admin/events/${e.id}`, { method: "PATCH", body: { votingOpen: false } }))}>Закрыть</button> : <button className="btn btn-gold btn-sm" onClick={() => wrap(() => api(`/api/admin/events/${e.id}`, { method: "PATCH", body: { votingOpen: true, votingMinutes: 120 } }), "Голосование открыто на 2 часа ✓")}>Открыть на 2 ч</button>) : <span className="text-muted">—</span>}</td>
                <td className="space-x-1 whitespace-nowrap pr-3 text-right">
                  <button className="btn btn-ghost btn-sm" onClick={() => wrap(async () => { const r = await api<{ notified: number; discord: { sent: boolean; reason: string } }>("/api/admin/announce", { body: { eventId: e.id } }); setMsg(`Анонс: уведомлено ${r.notified}; Discord: ${r.discord.sent ? "отправлено ✓" : r.discord.reason}`); })}>📣 Анонс</button>
                  <button className="btn btn-ghost btn-sm text-red-500" onClick={() => confirm("Удалить событие?") && wrap(() => api(`/api/admin/events/${e.id}`, { method: "DELETE" }))}>🗑</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type Sc = { id: number; teamId: number; teamName: string; title: string; authorName: string; updatedAt: string; size: number };
type News = { id: number; title: string; tag: string; createdAt: string };
function Content({ isAdmin }: { isAdmin: boolean }) {
  const { items, load } = useRes<Sc>("scripts");
  const news = useRes<News>("news", isAdmin);
  const [nf, setNf] = useState({ title: "", body: "" });
  if (!items) return <Spinner />;
  return (
    <div className="space-y-5">
      <section className="card overflow-x-auto">
        <h3 className="p-4 font-extrabold">📝 Листовки команд (модерация)</h3>
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-soft text-left text-xs uppercase text-muted"><tr><th className="p-3">Название</th><th>Команда</th><th>Автор</th><th>Размер</th><th>Обновлено</th><th /></tr></thead>
          <tbody>{items.map((s) => <tr key={s.id} className="border-t border-line"><td className="p-3 font-semibold">{s.title}</td><td>{s.teamName}</td><td>{s.authorName}</td><td>{s.size} б</td><td className="text-xs">{fmtDate(s.updatedAt, "ru")}</td><td className="space-x-1 pr-3 text-right"><Link className="btn btn-ghost btn-sm" href={`/team/${s.teamId}/scripts`}>Открыть</Link><button className="btn btn-ghost btn-sm text-red-500" onClick={() => confirm("Удалить листовку?") && api(`/api/admin/scripts/${s.id}`, { method: "DELETE" }).then(load)}>🗑</button></td></tr>)}</tbody>
        </table>
      </section>
      {isAdmin && news.items && (
        <section className="card p-4">
          <h3 className="mb-3 font-extrabold">📰 Новости</h3>
          <form className="mb-4 grid gap-2 md:grid-cols-[1fr_2fr_auto]" onSubmit={(e) => { e.preventDefault(); api("/api/admin/news", { body: nf }).then(() => { setNf({ title: "", body: "" }); news.load(); }); }}>
            <input className="input" placeholder="Заголовок" required minLength={3} value={nf.title} onChange={(e) => setNf({ ...nf, title: e.target.value })} />
            <input className="input" placeholder="Текст" required minLength={5} value={nf.body} onChange={(e) => setNf({ ...nf, body: e.target.value })} />
            <button className="btn btn-primary">Опубликовать</button>
          </form>
          <ul className="space-y-1 text-sm">{news.items.map((n) => <li key={n.id} className="flex items-center gap-2"><span className="flex-1">{n.title}</span><button className="text-red-500" onClick={() => api(`/api/admin/news/${n.id}`, { method: "DELETE" }).then(news.load)}>🗑</button></li>)}</ul>
        </section>
      )}
    </div>
  );
}

type Rp = { id: number; email: string; subject: string; message: string; status: string; createdAt: string };
function Reports() {
  const { items, load } = useRes<Rp>("reports");
  if (!items) return <Spinner />;
  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-muted">Обращений нет 🎉</p>}
      {items.map((r) => (
        <div key={r.id} className="card p-4">
          <div className="flex flex-wrap items-center gap-2"><b>{r.subject}</b><span className={`badge ${r.status === "open" ? "!bg-amber-500/15 !text-amber-600" : "!bg-emerald-500/15 !text-emerald-600"}`}>{r.status}</span><span className="text-xs text-muted">{r.email} · {fmtDate(r.createdAt, "ru")}</span></div>
          <p className="mt-1 text-sm">{r.message}</p>
          <button className="btn btn-ghost btn-sm mt-2" onClick={() => api(`/api/admin/reports/${r.id}`, { method: "PATCH", body: { status: r.status === "open" ? "resolved" : "open" } }).then(load)}>{r.status === "open" ? "✓ Решено" : "↺ Открыть снова"}</button>
        </div>
      ))}
    </div>
  );
}

type Us = { id: number; email: string; nickname: string; role: string; provider: string; createdAt: string };
function Users() {
  const { items, load } = useRes<Us>("users");
  const [msg, setMsg] = useState("");
  if (!items) return <Spinner />;
  return (
    <div>
      {msg && <div className="mb-3"><Alert kind="error">{msg}</Alert></div>}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[600px] text-sm">
          <thead className="bg-soft text-left text-xs uppercase text-muted"><tr><th className="p-3">Никнейм</th><th>Email</th><th>Вход</th><th>Роль</th></tr></thead>
          <tbody>{items.map((u) => <tr key={u.id} className="border-t border-line"><td className="p-3 font-semibold">{u.nickname}</td><td className="text-xs">{u.email}</td><td>{u.provider}</td><td><select className="input !min-h-8 !w-auto !py-1" value={u.role} onChange={(e) => api(`/api/admin/users/${u.id}`, { method: "PATCH", body: { role: e.target.value } }).then(load).catch((er) => setMsg(er.message))}>{["viewer", "captain", "editor", "performer", "moderator", "admin"].map((r) => <option key={r}>{r}</option>)}</select></td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

function Export() {
  const types = [["teams", "Команды"], ["standings", "Рейтинг (все сезоны)"], ["users", "Пользователи"], ["votes", "Итоги голосования"]];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {types.map(([k, l]) => (
        <div key={k} className="card p-5">
          <h3 className="font-extrabold">{l}</h3>
          <div className="mt-3 flex gap-2">
            <a className="btn btn-primary btn-sm" href={`/api/admin/export?type=${k}&format=csv`}>⬇ CSV</a>
            <a className="btn btn-ghost btn-sm" href={`/api/admin/export?type=${k}&format=xls`}>⬇ Excel</a>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AdminPage() {
  const { user, loading } = useAuth();
  const [tab, setTab] = useState("overview");
  if (loading) return <Spinner />;
  if (!user || (user.role !== "admin" && user.role !== "moderator"))
    return (
      <Container>
        <div className="card p-8 text-center"><div className="text-5xl">⛔</div><h2 className="mt-2 text-xl font-extrabold">Доступ только для модераторов и админов</h2><Link href="/login?next=/admin" className="btn btn-primary mt-4">Войти</Link></div>
      </Container>
    );
  const isAdmin = user.role === "admin";
  const tabs = [
    ["overview", "📊 Обзор"],
    ["teams", "👥 Команды"],
    ...(isAdmin ? [["standings", "⭐ Очки"], ["events", "📅 Расписание"]] : []),
    ["content", "🛡 Контент"],
    ["reports", "🚨 Обращения"],
    ...(isAdmin ? [["users", "🔑 Пользователи"], ["export", "⬇ Экспорт"]] : []),
  ];
  return (
    <>
      <PageHero title="⚙️ Админ-панель" sub={`Вы вошли как ${user.nickname} (${user.role}).`} />
      <Container className="space-y-5">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`btn btn-sm shrink-0 ${tab === k ? "btn-primary" : "btn-ghost"}`}>{l}</button>)}
        </div>
        {tab === "overview" && <Overview />}
        {tab === "teams" && <Teams />}
        {tab === "standings" && <Standings />}
        {tab === "events" && <Events />}
        {tab === "content" && <Content isAdmin={isAdmin} />}
        {tab === "reports" && <Reports />}
        {tab === "users" && <Users />}
        {tab === "export" && <Export />}
      </Container>
    </>
  );
}
