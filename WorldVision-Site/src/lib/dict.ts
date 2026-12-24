export const LOCALES = [
  { code: "ru", label: "Русский", short: "RU" },
  { code: "en", label: "English", short: "EN" },
  { code: "es", label: "Español", short: "ES" },
  { code: "fr", label: "Français", short: "FR" },
  { code: "de", label: "Deutsch", short: "DE" },
  { code: "zh", label: "中文", short: "中文" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];

type Row = [string, string, string, string, string, string]; // ru en es fr de zh

const T: Record<string, Row> = {
  "nav.home": ["Главная", "Home", "Inicio", "Accueil", "Start", "首页"],
  "nav.register": ["Регистрация команды", "Register team", "Registrar equipo", "Inscrire équipe", "Team anmelden", "队伍注册"],
  "nav.dashboard": ["Кабинет", "Dashboard", "Panel", "Tableau de bord", "Dashboard", "控制台"],
  "nav.leaderboard": ["Рейтинг", "Leaderboard", "Clasificación", "Classement", "Rangliste", "排行榜"],
  "nav.schedule": ["Расписание", "Schedule", "Calendario", "Calendrier", "Zeitplan", "赛程"],
  "nav.vote": ["Голосование", "Vote", "Votación", "Vote", "Abstimmung", "投票"],
  "nav.archive": ["Архив", "Archive", "Archivo", "Archives", "Archiv", "历史档案"],
  "nav.rules": ["Правила", "Rules", "Reglas", "Règles", "Regeln", "规则"],
  "nav.admin": ["Админ", "Admin", "Admin", "Admin", "Admin", "管理"],
  "nav.login": ["Войти", "Sign in", "Entrar", "Connexion", "Anmelden", "登录"],
  "nav.logout": ["Выйти", "Sign out", "Salir", "Déconnexion", "Abmelden", "退出"],
  "nav.profile": ["Профиль", "Profile", "Perfil", "Profil", "Profil", "个人资料"],
  "nav.scripts": ["Редактор выступлений", "Script editor", "Editor de guiones", "Éditeur de scripts", "Skript-Editor", "脚本编辑器"],
  "hero.slogan": ["Объединяя мир через игру", "Uniting the world through play", "Uniendo al mundo a través del juego", "Unir le monde par le jeu", "Die Welt durch Spiel vereinen", "以游戏联结世界"],
  "hero.sub": [
    "Глобальный культурно-развлекательный чемпионат внутри MMO-игры Parlamentum. Команды со всех континентов соревнуются в креативности, артистизме и командной работе.",
    "The global cultural entertainment championship inside the MMO game Parlamentum. Teams from every continent compete in creativity, artistry and teamwork.",
    "El campeonato cultural global dentro del MMO Parlamentum. Equipos de todos los continentes compiten en creatividad, arte y trabajo en equipo.",
    "Le championnat culturel mondial au sein du MMO Parlamentum. Des équipes de tous les continents s'affrontent en créativité, art et esprit d'équipe.",
    "Die globale Kulturmeisterschaft im MMO Parlamentum. Teams aller Kontinente messen sich in Kreativität, Kunst und Teamgeist.",
    "MMO 游戏 Parlamentum 中的全球文化娱乐锦标赛。来自各大洲的队伍比拼创意、表演与团队合作。",
  ],
  "cta.createTeam": ["Создать команду", "Create a team", "Crear equipo", "Créer une équipe", "Team gründen", "创建队伍"],
  "cta.ranking": ["Рейтинг", "Ranking", "Clasificación", "Classement", "Rangliste", "排行榜"],
  "cta.schedule": ["Расписание", "Schedule", "Calendario", "Calendrier", "Zeitplan", "赛程"],
  "cta.join": ["Присоединиться к шоу", "Join the show", "Únete al show", "Rejoindre le show", "Bei der Show mitmachen", "加入演出"],
  "home.countdown": ["До гранд-финала", "Until the Grand Final", "Para la Gran Final", "Avant la Grande Finale", "Bis zum Grand Final", "距离总决赛"],
  "home.news": ["Новости WorldVision", "WorldVision News", "Noticias WorldVision", "Actualités WorldVision", "WorldVision News", "WorldVision 新闻"],
  "home.teams": ["Команды сезона", "Teams of the season", "Equipos de la temporada", "Équipes de la saison", "Teams der Saison", "赛季队伍"],
  "home.map": ["Страны-участницы", "Participating countries", "Países participantes", "Pays participants", "Teilnehmerländer", "参赛国家"],
  "time.days": ["дн", "days", "días", "jours", "Tage", "天"],
  "time.hours": ["ч", "hrs", "h", "h", "Std", "时"],
  "time.minutes": ["мин", "min", "min", "min", "Min", "分"],
  "time.seconds": ["сек", "sec", "seg", "sec", "Sek", "秒"],
  "common.search": ["Поиск команд, стран, участников", "Search teams, countries, players", "Buscar equipos, países, jugadores", "Chercher équipes, pays, joueurs", "Teams, Länder, Spieler suchen", "搜索队伍、国家、选手"],
  "common.loading": ["Загрузка…", "Loading…", "Cargando…", "Chargement…", "Laden…", "加载中…"],
  "common.all": ["Все", "All", "Todos", "Tous", "Alle", "全部"],
  "common.save": ["Сохранить", "Save", "Guardar", "Enregistrer", "Speichern", "保存"],
  "common.cancel": ["Отмена", "Cancel", "Cancelar", "Annuler", "Abbrechen", "取消"],
  "common.next": ["Далее", "Next", "Siguiente", "Suivant", "Weiter", "下一步"],
  "common.back": ["Назад", "Back", "Atrás", "Retour", "Zurück", "返回"],
  "common.share": ["Поделиться", "Share", "Compartir", "Partager", "Teilen", "分享"],
  "common.more": ["Подробнее", "Read more", "Más", "Plus", "Mehr", "更多"],
  "common.theme": ["Тема", "Theme", "Tema", "Thème", "Design", "主题"],
  "lb.title": ["Мировой рейтинг", "World Leaderboard", "Clasificación mundial", "Classement mondial", "Weltrangliste", "世界排行榜"],
  "lb.team": ["Команда", "Team", "Equipo", "Équipe", "Team", "队伍"],
  "lb.points": ["Очки", "Points", "Puntos", "Points", "Punkte", "积分"],
  "lb.wins": ["Победы", "Wins", "Victorias", "Victoires", "Siege", "胜场"],
  "lb.played": ["Участий", "Played", "Jugados", "Participations", "Teilnahmen", "参赛"],
  "lb.trend": ["Тренд", "Trend", "Tendencia", "Tendance", "Trend", "趋势"],
  "lb.level": ["Уровень", "Level", "Nivel", "Niveau", "Level", "等级"],
  "lb.country": ["Страна", "Country", "País", "Pays", "Land", "国家"],
  "sch.title": ["Расписание мировых событий", "Global Schedule", "Calendario mundial", "Calendrier mondial", "Weltweiter Zeitplan", "全球赛程"],
  "vote.title": ["Голосование зрителей", "Audience Vote", "Voto del público", "Vote du public", "Publikumsabstimmung", "观众投票"],
  "vote.btn": ["Голосовать", "Vote", "Votar", "Voter", "Abstimmen", "投票"],
  "arc.title": ["Архив мировых сезонов", "Season Archive", "Archivo de temporadas", "Archives des saisons", "Saison-Archiv", "赛季档案"],
  "rules.title": ["Правила и помощь", "Rules & Help", "Reglas y ayuda", "Règles et aide", "Regeln & Hilfe", "规则与帮助"],
  "dash.title": ["Личный кабинет капитана", "Captain's Dashboard", "Panel del capitán", "Espace capitaine", "Kapitäns-Dashboard", "队长控制台"],
  "reg.title": ["Регистрация команды", "Team Registration", "Registro de equipo", "Inscription d'équipe", "Team-Anmeldung", "队伍注册"],
  "auth.email": ["Email", "Email", "Correo", "E-mail", "E-Mail", "邮箱"],
  "auth.password": ["Пароль", "Password", "Contraseña", "Mot de passe", "Passwort", "密码"],
  "footer.tagline": ["Глобальный чемпионат внутри Parlamentum", "The global championship inside Parlamentum", "El campeonato global dentro de Parlamentum", "Le championnat mondial dans Parlamentum", "Die globale Meisterschaft in Parlamentum", "Parlamentum 内的全球锦标赛"],
  "cont.europe": ["Европа", "Europe", "Europa", "Europe", "Europa", "欧洲"],
  "cont.asia": ["Азия", "Asia", "Asia", "Asie", "Asien", "亚洲"],
  "cont.americas": ["Америка", "Americas", "América", "Amériques", "Amerika", "美洲"],
  "cont.africa": ["Африка", "Africa", "África", "Afrique", "Afrika", "非洲"],
  "cont.oceania": ["Океания", "Oceania", "Oceanía", "Océanie", "Ozeanien", "大洋洲"],
};

const IDX: Record<Locale, number> = { ru: 0, en: 1, es: 2, fr: 3, de: 4, zh: 5 };

export function translate(locale: Locale, key: string): string {
  const row = T[key];
  if (!row) return key;
  return row[IDX[locale]] || row[1] || row[0];
}

export function detectLocale(): Locale {
  if (typeof window === "undefined") return "ru";
  const saved = localStorage.getItem("wv_locale");
  if (saved && saved in IDX) return saved as Locale;
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const l of langs) {
    const short = l.toLowerCase().slice(0, 2);
    if (short in IDX) return short as Locale;
  }
  return "en";
}
