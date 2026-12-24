# WorldVision REST API

Базовый URL: `/api`. Формат — JSON (`Content-Type: application/json` для запросов с телом).
Авторизация — httpOnly cookie `wv_session` (JWT). Ошибки: `{ "error": "сообщение" }` + HTTP-статус (400 валидация, 401 нет сессии, 403 нет прав, 404, 409 конфликт, 429 rate limit).

## Авторизация

| Метод | Путь | Описание |
|---|---|---|
| POST | `/auth/register` | `{email, password(≥6), nickname}` → создаёт аккаунт и сессию |
| POST | `/auth/login` | `{email, password}` |
| POST | `/auth/logout` | завершает сессию |
| GET | `/auth/me` | `{user, memberships[]}` (user = null, если не авторизован) |
| PATCH | `/auth/profile` | `{nickname?, countryCode?, bio?}` |
| POST | `/auth/oauth` | демо-вход Discord/Google: `{provider: "discord"|"google", nickname}` (при `DEMO_MODE=false` → 501) |
| POST | `/auth/forgot` | `{email}` → отправляет ссылку сброса (в демо-режиме ссылка возвращается в `devLink`) |
| POST | `/auth/reset` | `{token, password}` |

## Команды

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/teams` | все | список активных команд; `?checkName=...` → `{available}` |
| POST | `/teams` | авторизован | регистрация: `{name, countryCode, captainEmail, discord?, description?, captain, editor1, editor2, performer1, performer2?}` → статус `pending` |
| GET | `/teams/mine` | авторизован | мои команды: состав, история по сезонам, место в рейтинге, приглашения |
| POST | `/teams/{id}/members` | капитан | `{nickname, role: editor|performer, email?}` (лимиты: до 5 человек, 2 редактора, 2 презентера) |
| PATCH/DELETE | `/teams/{id}/members/{mid}` | капитан | смена роли/ника, удаление |
| POST | `/teams/{id}/invites` | капитан | `{memberId?, role, email?}` → `{link: "/join/<token>"}` |
| GET/POST | `/invites/{token}` | GET все, POST авторизован | информация о приглашении / принятие |

## Редактор выступлений

| Метод | Путь | Доступ | Описание |
|---|---|---|---|
| GET | `/teams/{id}/scripts` | член команды | папки, листовки, роль и права |
| POST | `/teams/{id}/scripts` | капитан, редактор | `{title, folderId?, content?, tags?}` |
| GET | `/teams/{id}/scripts/{sid}?since=<version>` | член команды | документ; при `since == version` возвращает `{unchanged:true, editors[]}` (опрос совместного редактирования) |
| PUT | `/teams/{id}/scripts/{sid}` | капитан, редактор | `{title?, content?, tags?, folderId?, baseVersion, force?}`; при несовпадении версии → **409** `conflict` |
| DELETE | `/teams/{id}/scripts/{sid}` | капитан, редактор | удаление |
| GET | `/teams/{id}/scripts/{sid}/revisions` | член команды | история изменений (кто, когда, что) |
| POST | `/teams/{id}/folders` | капитан, редактор | `{name}` |
| DELETE | `/teams/{id}/folders?folderId=` | капитан, редактор | удалить папку (листовки остаются в корне) |

## Публичные данные

| Метод | Путь | Описание |
|---|---|---|
| GET | `/home` | новости, топ-5, ближайший гранд-финал, страны, статистика |
| GET | `/leaderboard` | `?season=&continent=&country=&active=1&sort=points|wins|name|date&q=` → строки + данные графиков |
| GET | `/seasons` | архив сезонов: победитель, топ-5, статистика, моменты |
| GET | `/events` | расписание (+ ваше напоминание) |
| POST | `/events/{id}/remind` | `{hours: [48,24,1]}`; пустой массив — отключить |
| GET | `/search?q=` | поиск команд и участников |
| POST | `/reports` | обращение `{email, subject, message}` |
| POST | `/track` | анонимная статистика посещений `{path}` |

## Голосование

| Метод | Путь | Описание |
|---|---|---|
| GET | `/captcha` | `{question, token}` |
| GET | `/vote` | событие, финалисты, `open`, `myVote`, результаты (только после закрытия или для админа) |
| POST | `/vote` | `{teamId, captchaToken, captchaAnswer}`; 1 голос на аккаунт (409 при повторе), запрет голосовать за свою страну (403) |

## Уведомления

| Метод | Путь | Описание |
|---|---|---|
| GET | `/notifications` | уведомления пользователя (попутно формирует напоминания 48/24/1 ч) |
| POST | `/notifications` | `{readAll: true}` |
| POST | `/cron/reminders` | `Authorization: Bearer $CRON_SECRET` — рассылка напоминаний всем |

## API для Discord-бота

Если задан `BOT_API_KEY` — заголовок `x-api-key`.

| Метод | Путь | Описание |
|---|---|---|
| GET | `/bot/leaderboard?limit=10` | топ команд текущего сезона |
| GET | `/bot/events` | ближайшие события |

## Администрирование (`admin` / `moderator`)

| Метод | Путь | Роли | Описание |
|---|---|---|---|
| GET | `/admin/overview` | admin, moderator | аналитика: посещаемость, география, активность |
| GET | `/admin/{resource}` | см. ниже | список: `teams`, `standings`, `events`, `scripts`, `reports`, `users`, `news` |
| POST | `/admin/events`, `/admin/news` | admin | создание |
| PATCH | `/admin/teams/{id}` | admin, moderator | `{status: pending|active|blocked, active}` (одобрение создаёт строку рейтинга) |
| PATCH | `/admin/standings/{id}` | admin | `{points, wins, participations, trend, level}` |
| PATCH | `/admin/events/{id}` | admin | поля события; `{votingOpen: true, votingMinutes}` открывает/закрывает голосование |
| PATCH | `/admin/reports/{id}` | admin, moderator | `{status}` |
| PATCH | `/admin/users/{id}` | admin | `{role}` |
| DELETE | `/admin/{events|news|scripts|teams}/{id}` | admin (scripts — и moderator) | удаление |
| POST | `/admin/announce` | admin | `{eventId, message?}` — Discord webhook + уведомления всем |
| GET | `/admin/export?type=teams|standings|users|votes&format=csv|xls` | admin | выгрузка CSV / Excel |

Матрица ресурсов: `teams, scripts, reports` — admin + moderator; `standings, events, users, news` — только admin.

## Служебное

`GET /api/health` → `{ok: true}`.
