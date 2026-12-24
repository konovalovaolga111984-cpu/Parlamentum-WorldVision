"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { api } from "@/lib/client";
import { useI18n } from "@/components/Providers";
import CountrySelect from "@/components/CountrySelect";
import { Container, CountryLabel, PageHero, ShareButtons, Spinner, Stars, TeamAvatar, Trend } from "@/components/ui";
import { Donut, LineChart } from "@/components/Charts";
import { CONTINENTS } from "@/lib/countries";

const WorldMap = dynamic(() => import("@/components/WorldMap"), { ssr: false, loading: () => <Spinner /> });

type Row = { teamId: number; name: string; countryCode: string; continent: string; active: boolean; points: number; wins: number; participations: number; trend: number; level: number; rank: number; createdAt: string };
type Data = {
  season: { number: number; name: string; status: string } | null;
  seasons: { number: number; name: string; status: string }[];
  rows: Row[];
  charts: { top10: { teamId: number; name: string; history: number[] }[]; continents: { continent: string; points: number; teams: number }[]; activity: Record<string, number> } | null;
};

export default function LeaderboardPage() {
  const { t } = useI18n();
  const [season, setSeason] = useState("");
  const [continent, setContinent] = useState("all");
  const [country, setCountry] = useState("");
  const [onlyActive, setOnlyActive] = useState(false);
  const [sort, setSort] = useState("points");
  const [q, setQ] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(location.search);
    if (p.get("season")) setSeason(p.get("season")!);
    if (p.get("continent")) setContinent(p.get("continent")!);
    if (p.get("country")) setCountry(p.get("country")!);
    if (p.get("q")) setQ(p.get("q")!);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => {
      const p = new URLSearchParams({ continent, sort });
      if (season) p.set("season", season);
      if (country) p.set("country", country);
      if (onlyActive) p.set("active", "1");
      if (q.trim()) p.set("q", q.trim());
      api<Data>(`/api/leaderboard?${p}`).then(setData).catch(() => {});
    }, 200);
    return () => clearTimeout(id);
  }, [ready, season, continent, country, onlyActive, sort, q]);

  const rounds = data?.charts?.top10[0]?.history.length ?? 0;
  const labels = useMemo(() => Array.from({ length: rounds }, (_, i) => `R${i + 1}`), [rounds]);

  return (
    <>
      <PageHero title={`🏆 ${t("lb.title")}`} sub={data?.season ? `${data.season.name}${data.season.status === "current" ? " · идёт сейчас" : " · архив"}` : undefined}>
        <ShareButtons path="/leaderboard" text="Мировой рейтинг Parlamentum WorldVision" />
      </PageHero>
      <Container className="space-y-6">
        <div className="card grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label">Сезон</label>
            <select className="input" value={season} onChange={(e) => setSeason(e.target.value)}>
              <option value="">Текущий</option>
              {data?.seasons.map((s) => <option key={s.number} value={s.number}>{s.name}{s.status === "current" ? " (текущий)" : ""}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Страна</label>
            <div className="flex gap-2">
              <div className="flex-1"><CountrySelect value={country} onChange={setCountry} placeholder="Все страны" /></div>
              {country && <button className="btn btn-ghost btn-sm self-center" onClick={() => setCountry("")}>✕</button>}
            </div>
          </div>
          <div>
            <label className="label">Сортировка</label>
            <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="points">По очкам</option>
              <option value="wins">По победам</option>
              <option value="name">По алфавиту</option>
              <option value="date">По дате регистрации</option>
            </select>
          </div>
          <div>
            <label className="label">Поиск команды</label>
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Название…" />
          </div>
          <div className="flex flex-wrap items-center gap-2 md:col-span-2 lg:col-span-3">
            {["all", ...CONTINENTS].map((c) => (
              <button key={c} onClick={() => setContinent(c)} className={`btn btn-sm ${continent === c ? "btn-primary" : "btn-ghost"}`}>
                {c === "all" ? t("common.all") : t(`cont.${c}`)}
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-[#1a237e]" checked={onlyActive} onChange={(e) => setOnlyActive(e.target.checked)} />
            Только активные команды
          </label>
        </div>

        <div className="card overflow-x-auto">
          {!data ? (
            <Spinner />
          ) : (
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-soft text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3">🏆 #</th>
                  <th>🌍 {t("lb.country")}</th>
                  <th>👥 {t("lb.team")}</th>
                  <th className="text-right">⭐ {t("lb.points")}</th>
                  <th className="text-right">🥇 {t("lb.wins")}</th>
                  <th className="text-right">📊 {t("lb.played")}</th>
                  <th className="px-3">📈 {t("lb.trend")}</th>
                  <th>🎖️ {t("lb.level")}</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <motion.tr layout key={r.teamId} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className={`border-t border-line transition hover:bg-soft ${r.rank <= 3 ? "bg-gold/5" : ""} ${r.active ? "" : "opacity-60"}`}>
                    <td className="px-4 py-3 text-lg font-extrabold">{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}</td>
                    <td><CountryLabel code={r.countryCode} /></td>
                    <td>
                      <span className="flex items-center gap-2 font-bold"><TeamAvatar name={r.name} size={30} />{r.name}{!r.active && <span className="badge">неактивна</span>}</span>
                    </td>
                    <td className="text-right text-base font-extrabold text-ink">{r.points}</td>
                    <td className="text-right">{r.wins}</td>
                    <td className="text-right">{r.participations}</td>
                    <td className="px-3"><Trend v={r.trend} /></td>
                    <td><Stars n={r.level} /></td>
                  </motion.tr>
                ))}
                {data.rows.length === 0 && <tr><td colSpan={8} className="p-8 text-center text-muted">Ничего не найдено — измените фильтры</td></tr>}
              </tbody>
            </table>
          )}
        </div>

        {data?.charts && (
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-5 lg:col-span-2">
              <h2 className="mb-3 text-lg font-extrabold">📈 Прогресс топ-10 за сезон</h2>
              <LineChart labels={labels} series={data.charts.top10.map((x) => ({ name: x.name, data: x.history }))} />
            </section>
            <section className="card p-5">
              <h2 className="mb-3 text-lg font-extrabold">🔥 Тепловая карта активности</h2>
              <WorldMap values={data.charts.activity} valueLabel="участий" />
              <p className="mt-2 text-xs text-muted">Чем ярче страна — тем больше выступлений её команд в сезоне.</p>
            </section>
            <section className="card p-5">
              <h2 className="mb-3 text-lg font-extrabold">🥧 Очки по континентам</h2>
              <Donut data={data.charts.continents.map((c) => ({ label: `${t(`cont.${c.continent}`)} (${c.teams})`, value: c.points }))} />
            </section>
          </div>
        )}
      </Container>
    </>
  );
}
