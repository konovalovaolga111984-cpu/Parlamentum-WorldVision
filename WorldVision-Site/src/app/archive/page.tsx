"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { api, fmtDate } from "@/lib/client";
import { useI18n } from "@/components/Providers";
import { Container, CountryLabel, Flag, PageHero, Spinner, TeamAvatar } from "@/components/ui";

type Season = {
  id: number;
  number: number;
  name: string;
  startsAt: string;
  stats: { teams: number; countries: number; viewers: number };
  highlights: { title: string; text: string; image: string }[];
  winner: { id: number; name: string; countryCode: string; description: string | null; performance: string | null } | null;
  top5: { teamId: number; name: string; countryCode: string; points: number; rank: number }[];
};

export default function ArchivePage() {
  const { t, locale } = useI18n();
  const [seasons, setSeasons] = useState<Season[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [img, setImg] = useState<string | null>(null);

  useEffect(() => {
    api<{ seasons: Season[] }>("/api/seasons").then((r) => setSeasons(r.seasons));
  }, []);

  return (
    <>
      <PageHero title={`🏛 ${t("arc.title")}`} sub="История WorldVision: победители, финалисты и лучшие моменты прошедших сезонов." />
      <Container>
        {!seasons ? (
          <Spinner />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {seasons.map((s, i) => (
              <motion.article key={s.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 2) * 0.08 }} className="card overflow-hidden">
                <div className="hero-bg relative p-5 text-white">
                  <div className="stars absolute inset-0" />
                  <div className="relative flex items-start justify-between gap-3">
                    <div>
                      <div className="text-5xl font-black text-gold">S{s.number}</div>
                      <div className="font-semibold">{s.name}</div>
                      <div className="text-xs text-white/70">с {fmtDate(s.startsAt, locale, { dateStyle: "long" })}</div>
                    </div>
                    {s.winner && (
                      <div className="rounded-2xl bg-white/10 p-3 text-right backdrop-blur">
                        <div className="text-xs uppercase tracking-wider text-gold">🏆 Победитель</div>
                        <div className="mt-1 flex items-center justify-end gap-2">
                          <div>
                            <div className="font-extrabold">{s.winner.name}</div>
                            <div className="text-xs"><Flag code={s.winner.countryCode} /> {s.winner.performance && `«${s.winner.performance}»`}</div>
                          </div>
                          <TeamAvatar name={s.winner.name} size={48} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="p-5">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      [s.stats.teams, "команд"],
                      [s.stats.countries, "стран"],
                      [s.stats.viewers.toLocaleString(locale), "зрителей"],
                    ].map(([v, l]) => (
                      <div key={l as string} className="rounded-xl bg-soft p-2">
                        <div className="text-lg font-extrabold text-ink">{v}</div>
                        <div className="text-[11px] text-muted">{l}</div>
                      </div>
                    ))}
                  </div>
                  <h3 className="mb-2 mt-4 text-sm font-extrabold uppercase tracking-wide text-muted">Топ-5 финалистов</h3>
                  <ol className="space-y-1.5">
                    {s.top5.map((t5) => (
                      <li key={t5.teamId} className="flex items-center gap-2 text-sm">
                        <span className="w-6 text-center font-bold">{t5.rank <= 3 ? ["🥇", "🥈", "🥉"][t5.rank - 1] : t5.rank}</span>
                        <CountryLabel code={t5.countryCode} className="[&>span:last-child]:hidden" />
                        <span className="flex-1 truncate font-semibold">{t5.name}</span>
                        <span className="font-bold text-ink">{t5.points}</span>
                      </li>
                    ))}
                  </ol>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button className="btn btn-ghost btn-sm" onClick={() => setOpen(open === s.id ? null : s.id)}>🖼 Лучшие моменты</button>
                    <Link href={`/leaderboard?season=${s.number}`} className="btn btn-primary btn-sm">Полные результаты →</Link>
                  </div>
                  {open === s.id && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="mt-4 grid gap-3 overflow-hidden sm:grid-cols-3">
                      {s.highlights.map((h) => (
                        <button key={h.title} onClick={() => setImg(h.image)} className="group overflow-hidden rounded-xl border border-line text-left">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={h.image} alt={h.title} loading="lazy" className="h-24 w-full object-cover transition group-hover:scale-105" />
                          <div className="p-2">
                            <div className="text-xs font-bold">{h.title}</div>
                            <div className="text-[11px] text-muted">{h.text}</div>
                          </div>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </Container>
      {img && (
        <div className="fixed inset-0 z-[80] grid cursor-zoom-out place-items-center bg-black/80 p-4" onClick={() => setImg(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt="" className="max-h-[85vh] max-w-full rounded-2xl" />
        </div>
      )}
    </>
  );
}
