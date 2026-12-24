# 🌍 Parlamentum WorldVision

Глобальная платформа международного культурно-развлекательного конкурса внутри MMO-игры **Parlamentum**:
регистрация команд, редактор выступлений с совместным редактированием, мировой рейтинг, расписание, зрительское голосование, архив сезонов и админ-панель.

> Слоган: **«Объединяя мир через игру»** · Палитра: `#1a237e` (синий) · `#ffd700` (золото) · `#ff4081` (акцент)

## Стек

| Слой | Технологии |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4, Headless UI, Heroicons, Framer Motion, d3-geo (карта/глобус), PWA (manifest + service worker) |
| Backend | Route Handlers Next.js (REST, Node.js runtime), zod-валидация, JWT (jose, httpOnly cookie), bcrypt |
| БД | PostgreSQL + Drizzle ORM |
| i18n | RU, EN, ES, FR, DE, 中文 + автоопределение языка браузера |

## Быстрый старт

```bash
npm install
# .env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
JWT_SECRET=любая-длинная-случайная-строка

npx drizzle-kit push        # создаёт таблицы (или выполните docs/schema.sql)
npm run dev                 # http://localhost:3000
```

При первом обращении к API база **автоматически заполняется демо-данными** (32 команды, 5 сезонов, события, голоса, листовки).

### Демо-аккаунты

| Роль | Email | Пароль |
|---|---|---|
| Админ | admin@worldvision.test | admin123 |
| Модератор | moderator@worldvision.test | moderator123 |
| Капитан (команда Aurora Borealis) | captain@worldvision.test | captain123 |
| Редактор | editor@worldvision.test | editor123 |
| Презентер | performer@worldvision.test | performer123 |
| Зритель | viewer@worldvision.test | viewer123 |

Страница `/login` содержит кнопки быстрого подставления демо-данных.

### Переменные окружения

| Переменная | Назначение |
|---|---|
| `DATABASE_URL` | строка подключения PostgreSQL (обязательно) |
| `JWT_SECRET` | секрет подписи JWT и CAPTCHA (**обязательно сменить в продакшене**) |
| `COOKIE_SECURE=true` | флаг `Secure` для cookie сессии (включить при HTTPS) |
| `DEMO_MODE=false` | отключает демо-вход Discord/Google и выдачу ссылки сброса пароля в ответе API |
| `CSRF_ORIGIN_CHECK=on` | строгая проверка заголовка `Origin` для изменяющих запросов |
| `DISCORD_WEBHOOK_URL` | webhook для анонсов в Discord |
| `BOT_API_KEY` | ключ (`x-api-key`) для API Discord-бота (если не задан — открытый доступ) |
| `CRON_SECRET` | токен для `POST /api/cron/reminders` (рассылка напоминаний 48ч/24ч/1ч) |

## Структура страниц

| Маршрут | Описание |
|---|---|
| `/` | Герой с вращающимся глобусом, обратный отсчёт до гранд-финала, новости, карусель топ-5, карта стран, CTA |
| `/register` | Пошаговая регистрация команды (3 шага, проверка уникальности названия, 195 стран с флагами, авто-континент) |
| `/dashboard` | Кабинет капитана: статус, состав и роли, приглашения по ссылке, история, статистика, уведомления |
| `/team/[id]/scripts` | Редактор выступлений: дерево папок, WYSIWYG, эмодзи/символы, шаблоны, автосохранение 15 с, история версий, совместная работа, экспорт TXT/MD/PDF, предпросмотр (режим суфлёра) |
| `/leaderboard` | Таблица рейтинга с фильтрами/сортировкой, график топ-10, тепловая карта, диаграмма по континентам |
| `/schedule` | Календарь: месяц / список / таймлайн, часовой пояс пользователя, напоминания |
| `/vote` | Голосование: таймер, карточки финалистов, CAPTCHA, 1 голос на аккаунт, запрет голосовать за свою страну |
| `/archive` | Архив сезонов S1–S4: победитель, топ-5, статистика, галерея моментов |
| `/rules` | Правила, роли, очки, Fair Play, FAQ, контакты, форма обращения |
| `/admin` | Команды (одобрить/блок), очки, расписание, модерация, обращения, пользователи, аналитика, экспорт CSV/Excel |
| `/login`, `/reset-password`, `/profile`, `/join/[token]` | Авторизация, сброс пароля, профиль, принятие приглашения |

### Права доступа в редакторе

| Роль | Права |
|---|---|
| Капитан | полный контроль |
| Редактор | создание / редактирование / удаление |
| Презентер | просмотр + копирование (кнопка и клик по абзацу) |
| Модератор / Админ | полный доступ ко всем командам |

Права проверяются **на сервере** (`requireTeamRole`), HTML листовок очищается `sanitize-html` (защита от XSS).

## Безопасность

- JWT в `httpOnly` cookie (`SameSite=Lax`), срок 7 дней; пароли — bcrypt.
- Валидация всех входных данных (zod); тело запросов принимается только как `application/json` (защита от CSRF через формы), опциональная проверка `Origin`.
- Rate limiting (in-memory; для кластера замените на Redis): вход, регистрация, голосование, поиск, обращения.
- CAPTCHA для голосования: подписанная HMAC математическая задача (легко заменить на hCaptcha/Turnstile в `src/lib/captcha.ts`).
- Уникальные индексы БД: голос `(user, event)`, название команды, email.
- Для HTTPS на хостинге включите `COOKIE_SECURE=true`.

## Real-time и инфраструктура: что реализовано и что заменить в продакшене

| Требование | В прототипе | Для продакшена |
|---|---|---|
| WebSocket (голосование, редактор) | Опрос (polling) 4–8 с, присутствие в памяти (`src/lib/presence.ts`) | Socket.io / Ably / Pusher + Redis pub/sub |
| Redis (кэш, сессии, rate limit) | In-memory хранилища | Заменить `rateLimit` и `presence` на Redis |
| Email-рассылка | `sendMail` пишет в лог (`src/lib/notify.ts`) | Подключить Resend/SendGrid/SMTP |
| OAuth Discord / Google | Демо-вход по никнейму (`/api/auth/oauth`) | Auth.js / Passport, отключить `DEMO_MODE` |
| Push-уведомления | Browser Notification API при открытом сайте | Web Push (VAPID) + service worker |
| Напоминания 48/24/1 ч | Вычисляются при опросе уведомлений + `POST /api/cron/reminders` | Cron каждые 10–15 мин |
| Деплой | — | Frontend: Vercel/Netlify · БД: Neon/Supabase · Backend (при выносе): Railway/Render |

## Документация

- SQL-схема: [`docs/schema.sql`](docs/schema.sql) (Drizzle-схема: `src/db/schema.ts`)
- API: [`docs/API.md`](docs/API.md)
