"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, EVENT_TYPES, fmtDate, ROLE_LABELS } from "@/lib/client";
import { useAuth, useI18n } from "@/components/Providers";
import { Alert, Container, CountryLabel, PageHero, ShareButtons, Spinner, Stars, TeamAvatar, Trend } from "@/components/ui";

type Member = { id: number; userId: number | null; nickname: string; email: string | null; role: string };
type Mine = {
  team: { id: number; name: string; countryCode: string; continent: string; status: string; discord: string | null; description: string | null };
  myRole: string;
  members: Member[];
  history: { season: number; seasonName: string; current: boolean; points: number; wins: number; participations: number; trend: number; level: number; rank: number }[];
  current: { rank: number; points: number; wins: number; participations: number; trend: number; level: number } | null;
};
type Ev = { id: number; type: string; title: string; startsAt: string };
type Notif = { id: number; title: string; body: string; createdAt: string; read: boolean };

const STATUS: Record<string, [string, string]> = {
  active: ["Активна", "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"],
  pending: ["На проверке", "bg-amber-500/15 text-amber-600 dark:text-amber-400"],
  blocked: ["Заблокирована", "bg-red-500/15 text-red-600"],
};

export default function DashboardPage() {
  const { t, locale } = useI18n();
  const { user, loading } = useAuth();
  const [teams, setTeams] = useState<Mine[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [events, setEvents] = useState<Ev[]>([]);
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [msg, setMsg] = useState("");
  const [invite, setInvite] = useState<{ label: string; link: string } | null>(null);
  const [newNick, setNewNick] = useState("");
  const [newRole, setNewRole] = useState("editor");
  const [inviteEmail, setInviteEmail] = useState("");

  const load = useCallback(async () => {
    const r = await api<{ teams: Mine[] }>("/api/teams/mine");
    setTeams(r.teams);
  }, []);

  useEffect(() => {
    if (!user) return;
    load().catch(() => setTeams([]));
    api<{ events: Ev[] }>("/api/events").then((r) => setEvents(r.events.filter((e) => new Date(e.startsAt) > new Date()).slice(0, 4)));
    api<{ items: Notif[] }>("/api/notifications").then((r) => setNotifs(r.items.slice(0, 5)));
  }, [user, load]);

  if (loading || (user && !teams)) return <Spinner label={t("common.loading")} />;
  if (!user)
    return (
      <Container>
        <div className="card p-8 text-center">
          <div className="text-5xl">🔐</div>
          <h2 className="mt-3 text-xl font-extrabold">Войдите, чтобы открыть кабинет</h2>
          <Link href="/login?next=/dashboard" className="btn btn-primary mt-4">{t("nav.login")}</Link>
        </div>
      </Container>
    );
  if (!teams || teams.length === 0)
    return (
      <>
        <PageHero title={t("dash.title")} />
        <Container>
          <div className="card p-8 text-center">
            <div className="text-5xl">🎤</div>
            <h2 className="mt-3 text-xl font-extrabold">У вас ещё нет команды</h2>
            <p className="mt-1 text-muted">Создайте свою команду или примите приглашение от капитана по ссылке.</p>
            <Link href="/register" className="btn btn-gold mt-4">{t("cta.createTeam")}</Link>
          </div>
        </Container>
      </>
    );

  const cur = teams[Math.min(idx, teams.length - 1)];
  const isCaptain = cur.myRole === "captain";
  const st = STATUS[cur.team.status] ?? STATUS.pending;

  async function act(fn: () => Promise<unknown>, ok = "Сохранено ✓") {
    setMsg("");
    try {
      await fn();
      await load();
      setMsg(ok);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }
  const tid = cur.team.id;
  const makeInvite = (m: Member | null) =>
    act(async () => {
      const r = await api<{ link: string }>(`/api/teams/${tid}/invites`, { body: { memberId: m?.id, role: m?.role === "captain" ? "editor" : (m?.role ?? newRole), email: m ? undefined : inviteEmail || undefined } });
      setInvite({ label: m ? m.nickname : "новый участник", link: `${location.origin}${r.link}` });
    }, "Ссылка-приглашение создана ✓");

  return (
    <>
      <PageHero title={t("dash.title")} sub={`Добро пожаловать, ${user.nickname}! Ваша роль в команде: ${ROLE_LABELS[cur.myRole] ?? cur.myRole}.`} />
      <Container className="space-y-6">
        {teams.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {teams.map((tm, i) => (
              <button key={tm.team.id} onClick={() => setIdx(i)} className={`btn btn-sm ${i === idx ? "btn-primary" : "btn-ghost"}`}>{tm.team.name}</button>
            ))}
          </div>
        )}
        {msg && <Alert kind={msg.includes("✓") ? "success" : "error"}>{msg}</Alert>}

        <div className="card flex flex-wrap items-center gap-4 p-5">
          <TeamAvatar name={cur.team.name} size={72} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-extrabold">{cur.team.name}</h2>
              <span className={`badge ${st[1]}`}>{st[0]}</span>
            </div>
            <CountryLabel code={cur.team.countryCode} className="text-muted" /> · {t(`cont.${cur.team.continent}`)}
            {cur.team.discord && <a href={cur.team.discord} target="_blank" rel="noopener noreferrer" className="ml-2 text-sm font-semibold text-ink underline">Discord</a>}
            {cur.team.status === "pending" && <p className="mt-2 text-sm text-amber-600 dark:text-amber-400">Заявка на проверке у модераторов. Вы можете готовить номер уже сейчас.</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/team/${tid}/scripts`} className="btn btn-gold">✍️ Редактор выступлений</Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {[
            ["Место в рейтинге", cur.current ? `#${cur.current.rank}` : "—"],
            ["Очки сезона", cur.current?.points ?? 0],
            ["Победы", cur.current?.wins ?? 0],
            ["Участий", cur.current?.participations ?? 0],
          ].map(([l, v]) => (
            <div key={l as string} className="card p-4">
              <div className="text-xs text-muted">{l}</div>
              <div className="text-3xl font-extrabold text-ink">{v}</div>
            </div>
          ))}
          <div className="card p-4">
            <div className="text-xs text-muted">Уровень / тренд</div>
            <div className="mt-2 flex items-center justify-between"><Stars n={cur.current?.level ?? 1} /><Trend v={cur.current?.trend ?? 0} /></div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <section className="card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-lg font-extrabold">👥 Участники ({cur.members.length}/5)</h3>
              </div>
              <ul className="divide-y divide-line">
                {cur.members.map((m) => (
                  <li key={m.id} className="flex flex-wrap items-center gap-2 py-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-full bg-soft text-lg">{m.role === "captain" ? "👑" : m.role === "editor" ? "✍️" : "🎤"}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{m.nickname} {m.userId ? <span title="Аккаунт привязан" className="text-emerald-500">✓</span> : <span className="text-xs text-muted">(не привязан)</span>}</div>
                      <div className="text-xs text-muted">{m.email ?? "—"}</div>
                    </div>
                    {isCaptain && m.role !== "captain" ? (
                      <>
                        <select className="input !min-h-9 !w-auto !py-1 text-sm" value={m.role} onChange={(e) => act(() => api(`/api/teams/${tid}/members/${m.id}`, { method: "PATCH", body: { role: e.target.value } }))}>
                          <option value="editor">Редактор</option>
                          <option value="performer">Презентер</option>
                        </select>
                        {!m.userId && <button className="btn btn-ghost btn-sm" onClick={() => makeInvite(m)}>🔗 Пригласить</button>}
                        <button className="btn btn-ghost btn-sm text-red-500" onClick={() => confirm(`Удалить ${m.nickname}?`) && act(() => api(`/api/teams/${tid}/members/${m.id}`, { method: "DELETE" }))}>✕</button>
                      </>
                    ) : (
                      <span className="badge">{ROLE_LABELS[m.role]}</span>
                    )}
                  </li>
                ))}
              </ul>
              {invite && (
                <div className="mt-3 rounded-xl bg-soft p-3 text-sm">
                  <b>Приглашение для {invite.label}:</b>
                  <div className="mt-1 flex gap-2">
                    <input readOnly className="input !min-h-9 text-xs" value={invite.link} onFocus={(e) => e.target.select()} />
                    <button className="btn btn-primary btn-sm" onClick={() => navigator.clipboard?.writeText(invite.link)}>Копировать</button>
                  </div>
                </div>
              )}
              {isCaptain && cur.members.length < 5 && (
                <div className="mt-4 rounded-xl border border-dashed border-line p-3">
                  <div className="mb-2 text-sm font-bold">➕ Добавить / пригласить участника</div>
                  <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                    <input className="input" placeholder="Никнейм (для добавления)" value={newNick} onChange={(e) => setNewNick(e.target.value)} />
                    <select className="input sm:!w-auto" value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                      <option value="editor">Редактор</option>
                      <option value="performer">Презентер</option>
                    </select>
                    <input className="input" type="email" placeholder="Email (для приглашения, опционально)" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
                    <div className="flex gap-2">
                      <button className="btn btn-primary btn-sm" disabled={newNick.trim().length < 2} onClick={() => act(async () => { await api(`/api/teams/${tid}/members`, { body: { nickname: newNick, role: newRole } }); setNewNick(""); })}>Добавить</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => makeInvite(null)}>🔗 Ссылка</button>
                    </div>
                  </div>
                </div>
              )}
              {!isCaptain && <p className="mt-3 text-xs text-muted">Управлять составом может только капитан.</p>}
            </section>

            <section className="card overflow-x-auto p-5">
              <h3 className="mb-3 text-lg font-extrabold">📜 История выступлений и результаты</h3>
              <table className="w-full min-w-[480px] text-sm">
                <thead className="text-left text-xs text-muted">
                  <tr><th className="py-2">Сезон</th><th>Место</th><th>Очки</th><th>Победы</th><th>Участий</th></tr>
                </thead>
                <tbody>
                  {cur.history.map((h) => (
                    <tr key={h.season} className="border-t border-line">
                      <td className="py-2 font-semibold">S{h.season} {h.current && <span className="badge">текущий</span>}</td>
                      <td>{h.rank <= 3 ? ["🥇", "🥈", "🥉"][h.rank - 1] : "#"}{h.rank > 3 ? h.rank : ""}</td>
                      <td>{h.points}</td><td>{h.wins}</td><td>{h.participations}</td>
                    </tr>
                  ))}
                  {cur.history.length === 0 && <tr><td colSpan={5} className="py-4 text-muted">Пока нет выступлений</td></tr>}
                </tbody>
              </table>
            </section>
          </div>

          <div className="space-y-6">
            <section className="card p-5">
              <h3 className="mb-3 text-lg font-extrabold">🔔 Ближайшие события</h3>
              <ul className="space-y-2">
                {events.map((e) => (
                  <li key={e.id} className="rounded-xl bg-soft p-3 text-sm">
                    <div className="font-semibold">{EVENT_TYPES[e.type]?.icon} {e.title}</div>
                    <div className="text-xs text-muted">{fmtDate(e.startsAt, locale)}</div>
                  </li>
                ))}
              </ul>
              <Link href="/schedule" className="mt-3 inline-block text-sm font-semibold text-ink underline">Всё расписание →</Link>
            </section>
            <section className="card p-5">
              <h3 className="mb-3 text-lg font-extrabold">📬 Уведомления</h3>
              {notifs.length === 0 && <p className="text-sm text-muted">Нет уведомлений</p>}
              <ul className="space-y-2">
                {notifs.map((n) => (
                  <li key={n.id} className="rounded-xl border border-line p-3 text-sm">
                    <div className="font-semibold">{n.title}</div>
                    <div className="text-xs text-muted">{n.body}</div>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card p-5">
              <h3 className="mb-3 text-lg font-extrabold">📣 Поделиться</h3>
              <ShareButtons path="/leaderboard" text={`Команда ${cur.team.name} выступает на Parlamentum WorldVision!`} />
            </section>
          </div>
        </div>
      </Container>
    </>
  );
}
