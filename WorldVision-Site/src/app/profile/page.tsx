"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, ROLE_LABELS } from "@/lib/client";
import { useAuth } from "@/components/Providers";
import CountrySelect from "@/components/CountrySelect";
import { Alert, Container, CountryLabel, PageHero, Spinner } from "@/components/ui";

type Hist = { teams: { team: { id: number; name: string; countryCode: string }; myRole: string; history: { season: number; seasonName: string; points: number; rank: number }[] }[] };

export default function ProfilePage() {
  const { user, loading, refresh } = useAuth();
  const [nickname, setNickname] = useState("");
  const [country, setCountry] = useState("");
  const [bio, setBio] = useState("");
  const [msg, setMsg] = useState("");
  const [hist, setHist] = useState<Hist | null>(null);

  useEffect(() => {
    if (user) {
      setNickname(user.nickname);
      setCountry(user.countryCode ?? "");
      setBio(user.bio ?? "");
      api<Hist>("/api/teams/mine").then(setHist).catch(() => {});
    }
  }, [user]);

  if (loading) return <Spinner />;
  if (!user)
    return (
      <Container>
        <Alert>Войдите, чтобы открыть профиль. <Link href="/login?next=/profile" className="underline">Войти</Link></Alert>
      </Container>
    );

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    try {
      await api("/api/auth/profile", { method: "PATCH", body: { nickname, countryCode: country || null, bio: bio || null } });
      await refresh();
      setMsg("Профиль сохранён ✓");
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <>
      <PageHero title={`👤 ${user.nickname}`} sub={`${user.email} · роль: ${ROLE_LABELS[user.role] ?? user.role} · вход: ${user.provider}`} />
      <Container className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={save} className="card space-y-4 p-6">
          <h2 className="text-xl font-extrabold">Настройки профиля</h2>
          <div><label className="label">Никнейм</label><input className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} minLength={2} maxLength={24} required /></div>
          <div><label className="label">Страна (нужна для правила «нельзя голосовать за свою страну»)</label><CountrySelect value={country} onChange={setCountry} /></div>
          <div><label className="label">О себе</label><textarea className="input" rows={3} maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} /></div>
          {msg && <Alert kind={msg.includes("✓") ? "success" : "error"}>{msg}</Alert>}
          <button className="btn btn-primary">Сохранить</button>
        </form>
        <div className="card p-6">
          <h2 className="text-xl font-extrabold">История участия</h2>
          {!hist ? <Spinner /> : hist.teams.length === 0 ? (
            <p className="mt-3 text-muted">Вы пока не состоите в командах. <Link className="underline" href="/register">Создайте команду</Link> или примите приглашение.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {hist.teams.map((t) => (
                <li key={t.team.id} className="rounded-xl bg-soft p-4">
                  <div className="flex items-center justify-between"><b>{t.team.name}</b><span className="badge">{ROLE_LABELS[t.myRole]}</span></div>
                  <CountryLabel code={t.team.countryCode} className="text-sm text-muted" />
                  <ul className="mt-2 space-y-1 text-sm">
                    {t.history.map((h) => <li key={h.season}>S{h.season}: {h.rank} место · {h.points} очков</li>)}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </>
  );
}
