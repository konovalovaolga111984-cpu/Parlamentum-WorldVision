"use client";

import { useState } from "react";
import { Disclosure, DisclosureButton, DisclosurePanel } from "@headlessui/react";
import { api } from "@/lib/client";
import { useAuth, useI18n } from "@/components/Providers";
import { Alert, Container, PageHero } from "@/components/ui";

const FAQ: [string, string][] = [
  ["Кто может участвовать?", "Любой игрок Parlamentum. Команда состоит из 4–5 человек: командир, два редактора и 1–2 презентера. Один игрок может состоять только в одной команде в рамках сезона."],
  ["Сколько стоит участие?", "Участие бесплатное. Организаторы никогда не просят внутриигровую валюту за регистрацию."],
  ["Как проходит отбор?", "После проверки заявки команда попадает в рейтинг сезона. Затем — два полуфинала (по континентам) и гранд-финал, куда выходят 10 лучших."],
  ["Как формируется итоговая оценка?", "50% — оценка жюри, 50% — зрительское голосование (в финале). Дополнительные очки начисляются за участие и специальные номинации."],
  ["Можно ли голосовать за свою страну?", "Нет. Голосование за команду своей страны (и своей команды) заблокировано. Один аккаунт — один голос."],
  ["Как пригласить участников?", "В личном кабинете капитана создайте ссылку-приглашение для нужной роли и отправьте её игроку. Он примет приглашение после входа в аккаунт."],
  ["Что делать, если команду заблокировали?", "Напишите организаторам через форму ниже. Мы рассматриваем обращения в течение 72 часов."],
  ["Работает ли сайт как приложение?", "Да, WorldVision — PWA: в браузере выберите «Установить приложение». Включите push-уведомления в колокольчике, чтобы получать напоминания."],
];

const SECTIONS = [
  ["rules", "Правила участия"],
  ["roles", "Роли в команде"],
  ["scoring", "Начисление очков"],
  ["fairplay", "Fair Play"],
  ["faq", "FAQ"],
  ["contacts", "Контакты"],
  ["report", "Сообщить о проблеме"],
];

export default function RulesPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [form, setForm] = useState({ email: "", subject: "", message: "" });
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await api("/api/reports", { body: { ...form, email: form.email || user?.email || "" } });
      setMsg({ kind: "success", text: "Спасибо! Обращение отправлено организаторам." });
      setForm({ email: "", subject: "", message: "" });
    } catch (err) {
      setMsg({ kind: "error", text: (err as Error).message });
    }
  }

  const H = ({ id, children }: { id: string; children: React.ReactNode }) => <h2 id={id} className="section-title mb-4 scroll-mt-24">{children}</h2>;

  return (
    <>
      <PageHero title={`📖 ${t("rules.title")}`} sub="Всё, что нужно знать участникам и зрителям Parlamentum WorldVision." />
      <Container className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav className="card sticky top-20 hidden h-fit p-3 lg:block">
          <ul className="space-y-1 text-sm">
            {SECTIONS.map(([id, l]) => <li key={id}><a href={`#${id}`} className="block rounded-lg px-3 py-2 font-semibold text-muted hover:bg-soft hover:text-ink">{l}</a></li>)}
          </ul>
        </nav>
        <div className="space-y-12">
          <section>
            <H id="rules">📜 Правила участия</H>
            <div className="card space-y-3 p-6 text-sm leading-relaxed">
              <p><b>1. Формат.</b> WorldVision — сезонный чемпионат внутри игры Parlamentum. Сезон включает регистрацию, отборочные раунды, два полуфинала и гранд-финал.</p>
              <p><b>2. Регистрация.</b> Заявку подаёт капитан. Название команды должно быть уникальным и не содержать оскорблений. Заявки проверяются модераторами до 48 часов.</p>
              <p><b>3. Состав.</b> От 4 до 5 участников. Замена игроков допускается до начала полуфиналов.</p>
              <p><b>4. Номер.</b> Длительность выступления — до 4 минут. Контент должен быть оригинальным, соответствовать правилам игры и возрастному рейтингу 12+.</p>
              <p><b>5. Страна.</b> Команда представляет одну страну; не менее половины состава должны быть связаны с ней (проживание, происхождение, язык).</p>
              <p><b>6. Дисквалификация.</b> Плагиат, накрутка голосов, использование ботов, оскорбления и дискриминация ведут к снятию с конкурса.</p>
            </div>
          </section>
          <section>
            <H id="roles">👥 Структура команды и роли</H>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                ["👑", "Командир (Captain)", "Регистрирует команду, управляет составом и ролями, приглашает участников. Полный доступ к редактору выступлений."],
                ["✍️", "Редактор (Editor) × 2", "Пишут и редактируют сценарии: создают, меняют и удаляют листовки, ведут историю версий."],
                ["🎤", "Презентер (Performer) × 1–2", "Выступают на сцене. Видят сценарии и копируют текст в один клик во время выступления."],
              ].map(([i, t1, d]) => (
                <div key={t1} className="card p-5"><div className="text-4xl">{i}</div><h3 className="mt-2 font-extrabold">{t1}</h3><p className="mt-1 text-sm text-muted">{d}</p></div>
              ))}
            </div>
            <p className="mt-3 text-sm text-muted">Дополнительные роли платформы: Зритель (голосует), Модератор (проверяет заявки и контент), Админ (управляет сезоном).</p>
          </section>
          <section>
            <H id="scoring">⭐ Система начисления очков</H>
            <div className="card overflow-x-auto p-2">
              <table className="w-full min-w-[420px] text-sm">
                <thead className="text-left text-xs uppercase text-muted"><tr><th className="p-3">Действие</th><th>Очки</th></tr></thead>
                <tbody>
                  {[
                    ["Участие в отборочном раунде", "+20"],
                    ["Выход в полуфинал", "+50"],
                    ["Победа в полуфинале", "+100"],
                    ["Выход в гранд-финал", "+150"],
                    ["1 / 2 / 3 место в финале", "+400 / +300 / +200"],
                    ["Приз зрительских симпатий", "+75"],
                    ["Номинация «Лучший сценарий»", "+50"],
                    ["Нарушение Fair Play", "−50…−300"],
                  ].map(([a, p]) => <tr key={a} className="border-t border-line"><td className="p-3">{a}</td><td className="font-bold text-ink">{p}</td></tr>)}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-sm text-muted">Уровень команды (1–5 ★) растёт каждые 200 очков сезона.</p>
          </section>
          <section>
            <H id="fairplay">🤝 Кодекс поведения (Fair Play)</H>
            <ul className="card list-disc space-y-2 p-6 pl-10 text-sm">
              <li>Уважайте всех участников, зрителей и организаторов независимо от страны, языка и культуры.</li>
              <li>Запрещены накрутка голосов, мультиаккаунты и боты.</li>
              <li>Не используйте чужие сценарии без разрешения авторов.</li>
              <li>Никакой дискриминации, политической агитации и оскорблений на сцене и в чате.</li>
              <li>Принимайте решения жюри и модераторов; споры решайте через форму обращения.</li>
            </ul>
          </section>
          <section>
            <H id="faq">❓ FAQ</H>
            <div className="space-y-2">
              {FAQ.map(([q, a]) => (
                <Disclosure key={q} as="div" className="card">
                  <DisclosureButton className="flex w-full items-center justify-between gap-3 p-4 text-left font-bold">
                    {q}<span className="text-xl text-ink">＋</span>
                  </DisclosureButton>
                  <DisclosurePanel className="px-4 pb-4 text-sm text-muted">{a}</DisclosurePanel>
                </Disclosure>
              ))}
            </div>
          </section>
          <section>
            <H id="contacts">📬 Контакты организаторов</H>
            <div className="card grid gap-3 p-6 text-sm sm:grid-cols-3">
              <div><b>Email</b><br /><a className="text-ink underline" href="mailto:worldvision@parlamentum.example">worldvision@parlamentum.example</a></div>
              <div><b>Discord</b><br /><a className="text-ink underline" href="https://discord.gg/parlamentum" target="_blank" rel="noopener noreferrer">discord.gg/parlamentum</a></div>
              <div><b>Время ответа</b><br />до 72 часов</div>
            </div>
          </section>
          <section>
            <H id="report">🚨 Сообщить о проблеме</H>
            <form onSubmit={send} className="card space-y-4 p-6">
              {!user && <div><label className="label">Ваш email</label><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>}
              <div><label className="label">Тема</label><input className="input" required minLength={3} maxLength={120} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div>
              <div><label className="label">Описание</label><textarea className="input" rows={4} required minLength={10} maxLength={2000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></div>
              {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
              <button className="btn btn-primary">Отправить</button>
            </form>
          </section>
        </div>
      </Container>
    </>
  );
}
