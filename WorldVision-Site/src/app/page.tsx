"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { api, fmtDate } from "@/lib/client";
import { useI18n } from "@/components/Providers";
import { CountryLabel, Spinner, Stars, TeamAvatar, Trend, useCountdown } from "@/components/ui";

const Globe = dynamic(() => import("@/components/Globe"), { ssr: false, loading: () => <div className="h-[340px] w-[340px]" /> });
const WorldMap = dynamic(() => import("@/components/WorldMap"), { ssr: false, loading: () => <Spinner /> });

type Home = {
  season: { number: number; name: string } | null;
  next: { id: number; title: string; startsAt: string } | null;
  live: { id: number; title: string; votingEndsAt: string } | null;
  news: { id: number; title: string; body: string; image: string | null; tag: string; createdAt: string }[];
  top: { teamId: number; name: string; countryCode: string; points: number; wins: number; level: number; trend: number; rank: number }[];
  countries: string[];
  stats: { teams: number; countries: number; seasons: number };
};

function Countdown({ target }: { target?: string | null }) {
  const { t } = useI18n();
  const c = useCountdown(target);
  const items = [
    [c.d, t("time.days")],
    [c.h, t("time.hours")],
    [c.m, t("time.minutes")],
    [c.s, t("time.seconds")],
  ] as const;
  return (
    <div className="flex gap-2 sm:gap-3" aria-live="off">
      {items.map(([v, l]) => (
        <div key={l} className="min-w-[4.2rem] rounded-2xl border border-white/20 bg-white/10 px-3 py-2.5 text-center backdrop-blur sm:min-w-[5rem]">
          <div className="text-2xl font-extrabold tabular-nums text-gold sm:text-4xl">{String(c.ready ? v : 0).padStart(2, "0")}</div>
          <div className="text-[11px] uppercase tracking-wide text-white/70">{l}</div>
        </div>
      ))}
    </div>
  );
}

const MEDALS = ["🥇", "🥈", "🥉", "4", "5"];

function TeamCarousel({ top }: { top: Home["top"] }) {
  const ref = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const scroll = (dir: number) => {
    const el = ref.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const w = (card?.offsetWidth ?? 300) + 16;
    if (dir > 0 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 8) el.scrollTo({ left: 0, behavior: "smooth" });
    else el.scrollBy({ left: dir * w, behavior: "smooth" });
  };
  useEffect(() => {
    const id = setInterval(() => !paused.current && scroll(1), 4500);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="relative" onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}>
      <div ref={ref} className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
        {top.map((tm, i) => (
          <motion.div key={tm.teamId} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }} className="card relative min-w-[82%] snap-start overflow-hidden p-5 sm:min-w-[44%] lg:min-w-[31%]">
            <div className="absolute -right-6 -top-6 h-28 w-28 rounded-full bg-gold/20 blur-2xl" />
            <div className="flex items-center justify-between">
              <span className="text-3xl">{MEDALS[i]}</span>
              <Trend v={tm.trend} />
            </div>
            <div className="mt-3 flex items-center gap-3">
              <TeamAvatar name={tm.name} size={56} />
              <div className="min-w-0">
                <div className="truncate text-lg font-extrabold">{tm.name}</div>
                <CountryLabel code={tm.countryCode} className="text-sm text-muted" />
              </div>
            </div>
            <div className="mt-4 flex items-end justify-between">
              <div>
                <div className="text-3xl font-extrabold text-ink">{tm.points}</div>
                <div className="text-xs text-muted">очков · {tm.wins} 🏆</div>
              </div>
              <Stars n={tm.level} />
            </div>
          </motion.div>
        ))}
      </div>
      <div className="mt-3 flex justify-center gap-2">
        <button className="btn btn-ghost btn-sm" onClick={() => scroll(-1)} aria-label="Prev">←</button>
        <button className="btn btn-ghost btn-sm" onClick={() => scroll(1)} aria-label="Next">→</button>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { t, locale } = useI18n();
  const [d, setD] = useState<Home | null>(null);
  useEffect(() => {
    api<Home>("/api/home").then(setD).catch(() => {});
  }, []);

  return (
    <>
      <section className="hero-bg relative overflow-hidden text-white">
        <div className="stars absolute inset-0" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 lg:grid-cols-[1.1fr_.9fr] lg:py-20">
          <div>
            {d?.live && (
              <Link href="/vote" className="mb-5 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-bold shadow-lg">
                <span className="h-2 w-2 animate-ping rounded-full bg-white" /> LIVE · {d.live.title} — голосуйте! ❤️
              </Link>
            )}
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <p className="mb-2 text-sm font-semibold uppercase tracking-[0.25em] text-gold">Parlamentum · {d?.season?.name ?? "WorldVision"}</p>
              <h1 className="text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
                World<span className="gold-text">Vision</span>
              </h1>
              <p className="mt-3 text-2xl font-bold text-white sm:text-3xl">{t("hero.slogan")}</p>
              <p className="mt-4 max-w-xl text-white/80">{t("hero.sub")}</p>
            </motion.div>

            <div className="mt-8">
              <div className="mb-2 text-sm font-semibold text-white/80">
                ⏳ {t("home.countdown")}{d?.next ? ` — ${d.next.title}` : ""}
              </div>
              {d?.next ? <Countdown target={d.next.startsAt} /> : <div className="text-white/70">Дата следующего финала скоро будет объявлена</div>}
              {d?.next && <div className="mt-2 text-xs text-white/60">{fmtDate(d.next.startsAt, locale, { dateStyle: "full", timeStyle: "short" })}</div>}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn btn-gold">🎤 {t("cta.createTeam")}</Link>
              <Link href="/leaderboard" className="btn btn-glass">🏆 {t("cta.ranking")}</Link>
              <Link href="/schedule" className="btn btn-glass">📅 {t("cta.schedule")}</Link>
            </div>
          </div>
          <div className="floaty flex justify-center">
            <Globe active={d?.countries ?? []} size={400} />
          </div>
        </div>
        <div className="relative border-t border-white/10 bg-black/20">
          <div className="mx-auto grid max-w-7xl grid-cols-3 gap-2 px-4 py-4 text-center">
            {[
              [d?.stats.teams ?? "–", "команд"],
              [d?.stats.countries ?? "–", "стран"],
              [d?.stats.seasons ?? "–", "сезонов"],
            ].map(([v, l]) => (
              <div key={l as string}>
                <div className="text-2xl font-extrabold text-gold sm:text-3xl">{v}</div>
                <div className="text-xs uppercase tracking-wider text-white/70">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="section-title">📰 {t("home.news")}</h2>
        </div>
        {!d ? (
          <Spinner label={t("common.loading")} />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {d.news.slice(0, 6).map((n, i) => (
              <motion.article key={n.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.08 }} className={`card group overflow-hidden transition hover:-translate-y-1 hover:shadow-xl ${i === 0 ? "md:col-span-2 lg:col-span-1" : ""}`}>
                {n.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={n.image} alt="" loading="lazy" className="h-44 w-full object-cover transition duration-500 group-hover:scale-105" />
                )}
                <div className="p-5">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="badge">{n.tag}</span>
                    <span className="text-xs text-muted">{fmtDate(n.createdAt, locale, { dateStyle: "medium" })}</span>
                  </div>
                  <h3 className="text-lg font-bold">{n.title}</h3>
                  <p className="mt-1 text-sm text-muted">{n.body}</p>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-16">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="section-title">⭐ {t("home.teams")}</h2>
          <Link href="/leaderboard" className="text-sm font-semibold text-ink hover:underline">Весь рейтинг →</Link>
        </div>
        {d ? <TeamCarousel top={d.top} /> : <Spinner />}
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-16">
        <h2 className="section-title mb-6">🌍 {t("home.map")}</h2>
        <div className="card p-3 sm:p-6">
          <WorldMap active={d?.countries ?? []} />
          <div className="mt-3 flex items-center gap-4 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-gold" /> участвуют ({d?.stats.countries ?? 0})</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-sm bg-line" /> ждём вас</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-16">
        <div className="hero-bg relative overflow-hidden rounded-3xl p-8 text-center text-white sm:p-14">
          <div className="stars absolute inset-0" />
          <div className="relative">
            <h2 className="text-3xl font-extrabold sm:text-5xl">Ваша страна — на мировой сцене</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/80">Соберите команду из 4–5 человек, подготовьте номер и выступите перед зрителями со всего мира.</p>
            <Link href="/register" className="btn btn-gold mt-6 !px-8 !py-3 text-base">🌟 {t("cta.join")}</Link>
          </div>
        </div>
      </section>
    </>
  );
}
