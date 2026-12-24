import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import {
  events,
  news,
  notifications,
  scriptFolders,
  scriptRevisions,
  scripts,
  seasons,
  standings,
  teamMembers,
  teams,
  users,
  visits,
  votes,
} from "@/db/schema";
import { CONTINENT_OF } from "@/lib/countries";

const px = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200`;
const IMG = [13230484, 5193526, 4218027, 167605, 20993079, 30215324, 7081216].map(px);

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TEAMS: [string, string, string, string][] = [
  ["Aurora Borealis", "NO", "Северное сияние в формате мюзикла: нордические легенды и электро-фолк.", "Симфония северного сияния"],
  ["Neon Samurai", "JP", "Киберпанк-театр кабуки с живым дубляжом.", "Неоновая катана"],
  ["Samba Storm", "BR", "Карнавал, барабаны и стендап в одном номере.", "Шторм карнавала"],
  ["Северный Ветер", "RU", "Поэтический слэм и эпические былины.", "Былина будущего"],
  ["Les Étoiles", "FR", "Парижский кабаре-квиз с шансоном.", "Ночь в Монмартре"],
  ["Bella Notte", "IT", "Опера встречает рэп.", "Ария 2.0"],
  ["Fiesta Fuego", "ES", "Фламенко-шоу с юмористическим монологом.", "Огонь фиесты"],
  ["Berlin Beats", "DE", "Техно-пародия на классическую драму.", "Faust.exe"],
  ["Maple Harmony", "CA", "Акапелла и истории дальнего севера.", "Голоса клёна"],
  ["Liberty Stars", "US", "Бродвейский мюзикл в стиле MMO.", "Broadway Online"],
  ["Outback Echo", "AU", "Диджериду-перформанс и сказки аборигенов.", "Эхо глубинки"],
  ["Seoul Sparks", "KR", "K-pop хореография в виртуальной сцене.", "Spark Parade"],
  ["Dragon Pearl", "CN", "Театр теней и вэньянь-поэзия.", "Жемчужина дракона"],
  ["Taj Rhythm", "IN", "Болливудский танец и мини-драма.", "Ритм Тадж-Махала"],
  ["Nile Pharaohs", "EG", "Исторический спектакль о фараонах.", "Тайна пирамид"],
  ["Savanna Pulse", "ZA", "Африканские ритмы и сториттеллинг.", "Пульс саванны"],
  ["Lagos Lights", "NG", "Афробит и сатира.", "Огни Лагоса"],
  ["Andes Condor", "PE", "Андская музыка и легенды инков.", "Полёт кондора"],
  ["Cedar Voices", "LB", "Хоровое пение и поэзия кедров.", "Голоса кедров"],
  ["Anatolia Fire", "TR", "Танец дервишей и театр теней.", "Огонь Анатолии"],
  ["Vistula Wolves", "PL", "Фолк-метал баллада.", "Волки Вислы"],
  ["Kiwi Waves", "NZ", "Хака и современный театр.", "Волна киви"],
  ["Mariachi Sol", "MX", "Мариачи-комедия.", "Солнце Мехико"],
  ["Tango Nights", "AR", "Танго с драматургией.", "Последнее танго"],
  ["Lion City", "SG", "Мультикультурный микс-шоу.", "Город-лев"],
  ["Kyiv Sunflowers", "UA", "Народные песни и стендап.", "Подсолнухи"],
  ["Sahara Winds", "MA", "Берберская музыка и сказки.", "Ветры Сахары"],
  ["Nordic Spark", "SE", "Поп-пародия на АББА.", "Dancing Queen Reloaded"],
  ["Aegean Gold", "GR", "Античная трагедия в формате комедии.", "Новая Одиссея"],
  ["Lisbon Fado", "PT", "Фаду и поэзия моря.", "Сауда́де"],
  ["Steppe Eagles", "KZ", "Домбра-рок и эпос.", "Орлы степи"],
  ["Nairobi Beat", "KE", "Бенга-ритмы и уличный театр.", "Бит Найроби"],
  ["Pending Pandas", "TH", "Новая команда на проверке.", "Бамбуковый сон"],
  ["Waiting Wombats", "AU", "Новая команда на проверке.", "Вомбат-шоу"],
];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

let seedPromise: Promise<void> | null = null;
export function ensureSeed() {
  if (!seedPromise) {
    seedPromise = run().catch((e) => {
      seedPromise = null;
      throw e;
    });
  }
  return seedPromise;
}

async function run() {
  const [{ c }] = await db.select({ c: sql<number>`count(*)::int` }).from(seasons);
  if (c > 0) return;
  console.log("[seed] заполняю демо-данные WorldVision…");
  const rand = rng(42);
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const t0 = now.getTime();

  // ---- пользователи ----
  const h = (p: string) => bcrypt.hashSync(p, 8);
  const demo = await db
    .insert(users)
    .values([
      { email: "admin@worldvision.test", passwordHash: h("admin123"), nickname: "WV_Admin", role: "admin", countryCode: "NO" },
      { email: "moderator@worldvision.test", passwordHash: h("moderator123"), nickname: "WV_Mod", role: "moderator", countryCode: "DE" },
      { email: "captain@worldvision.test", passwordHash: h("captain123"), nickname: "NorthStar", role: "captain", countryCode: "NO" },
      { email: "editor@worldvision.test", passwordHash: h("editor123"), nickname: "LyricSmith", role: "editor", countryCode: "NO" },
      { email: "performer@worldvision.test", passwordHash: h("performer123"), nickname: "StageFox", role: "performer", countryCode: "NO" },
      { email: "viewer@worldvision.test", passwordHash: h("viewer123"), nickname: "Fan_2026", role: "viewer", countryCode: "BR" },
    ])
    .returning();
  const [admin, , captain, editor, performer] = demo;

  // ---- команды ----
  const teamRows = await db
    .insert(teams)
    .values(
      TEAMS.map(([name, cc, description, performance], i) => ({
        name,
        nameKey: name.toLowerCase(),
        countryCode: cc,
        continent: CONTINENT_OF[cc],
        captainId: i === 0 ? captain.id : null,
        captainEmail: i === 0 ? captain.email : `captain@${name.toLowerCase().replace(/[^a-z]/g, "")}.example`,
        discord: i % 3 === 0 ? `https://discord.gg/wv${i}abc` : null,
        description,
        performance,
        status: i >= 30 ? "pending" : "active",
        active: !(i === 17 || i === 25),
        createdAt: new Date(t0 - (90 - i * 2) * DAY),
      })),
    )
    .returning();

  const members: (typeof teamMembers.$inferInsert)[] = [];
  teamRows.forEach((t, i) => {
    if (i === 0) {
      members.push(
        { teamId: t.id, userId: captain.id, nickname: "NorthStar", email: captain.email, role: "captain" },
        { teamId: t.id, userId: editor.id, nickname: "LyricSmith", email: editor.email, role: "editor" },
        { teamId: t.id, nickname: "RimeWeaver", role: "editor" },
        { teamId: t.id, userId: performer.id, nickname: "StageFox", email: performer.email, role: "performer" },
        { teamId: t.id, nickname: "EchoMia", role: "performer" },
      );
    } else {
      const base = t.name.split(" ")[0].replace(/[^A-Za-zА-Яа-я]/g, "");
      members.push(
        { teamId: t.id, nickname: `${base}_Cap`, email: t.captainEmail, role: "captain" },
        { teamId: t.id, nickname: `${base}_Ink`, role: "editor" },
        { teamId: t.id, nickname: `${base}_Quill`, role: "editor" },
        { teamId: t.id, nickname: `${base}_Voice`, role: "performer" },
      );
    }
  });
  await db.insert(teamMembers).values(members);

  // ---- сезоны ----
  const imgs = (n: number) => [IMG[n % 7], IMG[(n + 1) % 7], IMG[(n + 2) % 7]];
  const seasonDefs = [
    { number: 1, name: "Season 1 — Первый звонок", start: t0 - 70 * DAY - 3 * 180 * DAY, stats: { teams: 18, countries: 14, viewers: 12400 } },
    { number: 2, name: "Season 2 — Новые горизонты", start: t0 - 70 * DAY - 2 * 180 * DAY, stats: { teams: 31, countries: 22, viewers: 38900 } },
    { number: 3, name: "Season 3 — Голоса континентов", start: t0 - 70 * DAY - 180 * DAY, stats: { teams: 44, countries: 31, viewers: 81250 } },
    { number: 4, name: "Season 4 — Золотая эра", start: t0 - 70 * DAY - 90 * DAY, stats: { teams: 58, countries: 40, viewers: 143700 } },
    { number: 5, name: "Season 5 — Одно небо", start: t0 - 70 * DAY, stats: { teams: 30, countries: 28, viewers: 0 } },
  ];
  const approved = teamRows.filter((t) => t.status === "active");
  const shuffle = <T,>(arr: T[]) => [...arr].sort(() => rand() - 0.5);
  const seasonRows = [];
  const standingRows: (typeof standings.$inferInsert)[] = [];
  let currentTop: number[] = [];
  for (const s of seasonDefs) {
    const current = s.number === 5;
    const pool = current ? approved : shuffle(approved).slice(0, 10 + s.number * 3);
    const rounds = 8;
    const scored = pool.map((t) => {
      const points = Math.round(150 + rand() * 850);
      const w = Array.from({ length: rounds }, () => 0.3 + rand());
      const sumW = w.reduce((a, b) => a + b, 0);
      let acc = 0;
      const history = w.map((x, k) => {
        acc += (x / sumW) * points;
        return k === rounds - 1 ? points : Math.round(acc);
      });
      return { t, points, history };
    });
    scored.sort((a, b) => b.points - a.points);
    const [row] = await db
      .insert(seasons)
      .values({
        number: s.number,
        name: s.name,
        status: current ? "current" : "archive",
        startsAt: new Date(s.start),
        endsAt: current ? null : new Date(s.start + 170 * DAY),
        winnerTeamId: current ? null : scored[0].t.id,
        stats: s.stats,
        highlights: [
          { title: "Незабываемый финал", text: "Зал замер, когда победители исполнили финальную балладу.", image: imgs(s.number)[0] },
          { title: "Дуэт континентов", text: "Неожиданный совместный номер команд из Азии и Африки.", image: imgs(s.number)[1] },
          { title: "Овации зрителей", text: "Рекордное количество голосов в истории чемпионата.", image: imgs(s.number)[2] },
        ],
      })
      .returning();
    seasonRows.push(row);
    scored.forEach((x, i) => {
      standingRows.push({
        seasonId: row.id,
        teamId: x.t.id,
        points: x.points,
        wins: i === 0 ? 2 + Math.floor(rand() * 2) : Math.floor(rand() * 2),
        participations: 3 + Math.floor(rand() * 6),
        trend: Math.floor(rand() * 7) - 2,
        level: Math.max(1, Math.min(5, Math.ceil(x.points / 200))),
        history: x.history,
      });
    });
    if (current) currentTop = scored.slice(0, 10).map((x) => x.t.id);
  }
  await db.insert(standings).values(standingRows);
  const season5 = seasonRows[4];

  // ---- события ----
  const byCont = (conts: string[]) => approved.filter((t) => conts.includes(t.continent)).map((t) => t.id);
  const ev = (type: string, title: string, description: string, start: number, durH: number, extra: Partial<typeof events.$inferInsert> = {}) => ({
    seasonId: season5.id,
    type,
    title,
    description,
    startsAt: new Date(start),
    endsAt: new Date(start + durH * HOUR),
    streamUrl: "https://twitch.tv/parlamentum",
    chatUrl: "https://discord.gg/parlamentum",
    teamIds: [] as number[],
    ...extra,
  });
  await db.insert(events).values([
    ev("registration", "Регистрация на Season 5", "Открыта регистрация команд. Каждая команда — от 4 до 5 участников: капитан, два редактора и 1–2 презентера. Проверка заявок занимает до 48 часов.", t0 - 30 * DAY, 34 * 24),
    ev("semifinal", "Отборочный полуфинал (Wild Card)", "Закрытый отбор: 20 команд, 8 проходят дальше. Формат — 4 минуты на номер, жюри из 5 модераторов.", t0 - 9 * DAY, 3, { teamIds: byCont(["europe", "asia"]).slice(0, 10) }),
    ev("semifinal", "Полуфинал A — Европа и Африка", "Первый полуфинал сезона. 12 команд из Европы и Африки, 5 лучших выходят в гранд-финал. Голосуют жюри (50%) и зрители (50%).", t0 + 3 * DAY, 3, { teamIds: byCont(["europe", "africa"]) }),
    ev("semifinal", "Полуфинал B — Азия, Америка и Океания", "Второй полуфинал: Азия, Америка и Океания. 5 лучших проходят в гранд-финал.", t0 + 5 * DAY, 3, { teamIds: byCont(["asia", "americas", "oceania"]) }),
    ev("grand_final", "Гранд-финал Season 5", "Главное событие сезона! 10 финалистов, прямой эфир на всех языках, голосование зрителей со всего мира.", t0 + 9 * DAY, 3, { teamIds: currentTop }),
    ev("awards", "Церемония награждения", "Вручение кубков WorldVision, номинации «Лучший сценарий», «Лучший презентер», «Приз зрительских симпатий».", t0 + 9 * DAY + 3 * HOUR, 1, { teamIds: currentTop.slice(0, 5) }),
    ev("afterparty", "After-party WorldVision", "Свободный чат, мини-игры, караоке на главной площади Parlamentum.", t0 + 9 * DAY + 4 * HOUR, 4),
  ]);
  const [live] = await db
    .insert(events)
    .values(
      ev("grand_final", "Гранд-финал: Winter Cup", "Специальный зимний финал с открытым зрительским голосованием. Выберите своего фаворита — голос можно отдать один раз!", t0 - HOUR, 4, {
        teamIds: currentTop,
        votingOpen: true,
        votingEndsAt: new Date(t0 + 3 * HOUR),
      }),
    )
    .returning();

  // ---- зрители и голоса ----
  const viewers = await db
    .insert(users)
    .values(
      Array.from({ length: 90 }, (_, i) => ({
        email: `viewer${i}@seed.local`,
        nickname: `Viewer${i}`,
        role: "viewer",
        provider: "seed",
        countryCode: ["US", "BR", "DE", "JP", "IN", "FR", "ES", "RU", "NG", "AU"][i % 10],
      })),
    )
    .returning({ id: users.id });
  await db.insert(votes).values(
    viewers.map((v) => {
      const idx = Math.min(currentTop.length - 1, Math.floor(Math.pow(rand(), 1.6) * currentTop.length));
      return { userId: v.id, eventId: live.id, teamId: currentTop[idx] };
    }),
  );

  // ---- новости ----
  await db.insert(news).values([
    { title: "Старт Season 5: «Одно небо»", body: "Открыта регистрация на пятый сезон. Новые категории, больше времени на выступление и обновлённый редактор сценариев.", image: IMG[0], tag: "season", createdAt: new Date(t0 - 3 * DAY) },
    { title: "Winter Cup: голосование открыто", body: "Зрители выбирают фаворита зимнего финала. Голосуйте до окончания таймера — один голос на аккаунт.", image: IMG[1], tag: "vote", createdAt: new Date(t0 - HOUR) },
    { title: "Рекорд: 28 стран в одном сезоне", body: "К чемпионату присоединились команды из Перу, Казахстана и Новой Зеландии. География WorldVision продолжает расти.", image: IMG[2], tag: "world", createdAt: new Date(t0 - 6 * DAY) },
    { title: "Новый редактор выступлений", body: "Совместное редактирование, история изменений и экспорт в PDF, TXT и Markdown уже доступны капитанам и редакторам.", image: IMG[3], tag: "tech", createdAt: new Date(t0 - 10 * DAY) },
    { title: "Fair Play: обновлённый кодекс", body: "Мы уточнили правила поведения на сцене и в чате. Ознакомьтесь с кодексом в разделе «Правила».", image: IMG[4], tag: "rules", createdAt: new Date(t0 - 14 * DAY) },
  ]);

  // ---- листовки демо-команды ----
  const t1 = teamRows[0];
  const folders = await db
    .insert(scriptFolders)
    .values(["Приветствия", "Основной номер", "FAQ / ответы", "Финальные слова"].map((name) => ({ teamId: t1.id, name })))
    .returning();
  const sc = await db
    .insert(scripts)
    .values([
      { teamId: t1.id, folderId: folders[0].id, title: "Приветствие зрителей", content: "<p>🌍 <b>Добрый вечер, мир!</b></p><p>Мы — <span style=\"color:#1a237e\"><b>Aurora Borealis</b></span> из Норвегии. Сегодня мы подарим вам <i>северное сияние</i> прямо на сцене ✨</p>", tags: ["intro", "ru"], authorId: captain.id, authorName: "NorthStar", version: 3 },
      { teamId: t1.id, folderId: folders[1].id, title: "Симфония северного сияния — акт I", content: "<h2>Акт I — Рассвет</h2><p>[Свет медленно нарастает. Звучит арфа.]</p><p><b>Презентер 1:</b> «Когда небо забывает свои цвета, мы помогаем ему вспомнить».</p><p><b>Презентер 2:</b> «…и тогда начинается танец света». ♪</p><ul><li>Пауза 3 секунды</li><li>Эмоут: 🎶</li></ul>", tags: ["act1", "main"], authorId: editor.id, authorName: "LyricSmith", version: 5 },
      { teamId: t1.id, folderId: folders[2].id, title: "Ответы на вопросы жюри", content: "<p><b>Q: Что вдохновило ваш номер?</b></p><p>A: Легенды Севера и желание объединить зрителей со всего мира.</p>", tags: ["faq"], authorId: captain.id, authorName: "NorthStar", version: 1 },
      { teamId: t1.id, folderId: folders[3].id, title: "Финальные слова", content: "<p>Спасибо вам, мир! <b>Одно небо — одна сцена.</b> 💙💛</p>", tags: ["outro"], authorId: captain.id, authorName: "NorthStar", version: 1 },
    ])
    .returning();
  await db.insert(scriptRevisions).values([
    { scriptId: sc[1].id, userId: captain.id, userName: "NorthStar", summary: "Создан документ", content: "<h2>Акт I — Рассвет</h2>", version: 1, createdAt: new Date(t0 - 2 * DAY) },
    { scriptId: sc[1].id, userId: editor.id, userName: "LyricSmith", summary: "+180 символов", content: "<h2>Акт I — Рассвет</h2><p>[Свет медленно нарастает.]</p>", version: 3, createdAt: new Date(t0 - DAY) },
    { scriptId: sc[1].id, userId: editor.id, userName: "LyricSmith", summary: "+95 символов", content: sc[1].content, version: 5, createdAt: new Date(t0 - 3 * HOUR) },
  ]);
  await db.insert(notifications).values([
    { userId: captain.id, title: "Добро пожаловать в WorldVision!", body: "Ваша команда Aurora Borealis одобрена и участвует в Season 5.", link: "/dashboard" },
    { userId: captain.id, title: "Полуфинал A через 3 дня", body: "Подготовьте номер в редакторе выступлений.", link: "/schedule" },
  ]);
  void admin;

  // ---- посещаемость для аналитики ----
  const paths = ["/", "/leaderboard", "/schedule", "/vote", "/archive", "/rules", "/register"];
  const ctry = ["US", "RU", "DE", "BR", "JP", "FR", "IN", "ES", "CN", "NG", "AU", "GB"];
  await db.insert(visits).values(
    Array.from({ length: 420 }, () => ({
      path: paths[Math.floor(rand() * paths.length)],
      country: ctry[Math.floor(Math.pow(rand(), 1.4) * ctry.length)],
      createdAt: new Date(t0 - Math.floor(rand() * 14 * DAY)),
    })),
  );
  console.log("[seed] готово");
}
