"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { api, fmtDate, ROLE_LABELS } from "@/lib/client";
import { useAuth, useI18n } from "@/components/Providers";
import { Alert, Container, CountryLabel, Spinner } from "@/components/ui";

type Folder = { id: number; name: string };
type Item = { id: number; title: string; folderId: number | null; tags: string[]; updatedAt: string };
type Script = { id: number; title: string; content: string; tags: string[]; folderId: number | null; authorName: string; version: number; createdAt: string; updatedAt: string };
type Meta = {
  team: { id: number; name: string; countryCode: string };
  role: string;
  canWrite: boolean;
  canDelete: boolean;
  me: { id: number; nickname: string };
  folders: Folder[];
  scripts: Item[];
};
type Rev = { id: number; userName: string; summary: string; content: string; version: number; createdAt: string };
type Status = "saved" | "dirty" | "saving" | "conflict" | "error";

const EMOJIS = "😀 😂 😍 🥳 😎 🤩 😭 🙏 👏 🔥 ✨ 🎤 🎶 🎭 🌍 🌟 🏆 💙 💛 ❤️ 🎉 🎬 🎵 🎸 🥁 🎹 💃 🕺 👑 🚀 🌈 ☀️ 🌙 ⭐ 🇷🇺 🇺🇸 🇫🇷 🇩🇪 🇪🇸 🇨🇳 🇯🇵 🇧🇷".split(" ");
const SYMBOLS = "★ ☆ ♪ ♫ ♥ ♦ ✦ ✧ ∞ © ™ ® → ← ↑ ↓ « » „ “ — – … • ° ± × ÷ № §".split(" ");
const COLORS = ["#1a237e", "#ffd700", "#ff4081", "#e53935", "#43a047", "#00acc1", "#8e24aa", "#111111"];

const TEMPLATES: { name: string; html: string }[] = [
  { name: "👋 Приветствие", html: "<p>🌍 <b>Добрый вечер, мир!</b></p><p>Мы — команда <b>[название]</b> из <b>[страна]</b>. Сегодня мы расскажем вам историю, которая объединяет всех нас. ✨</p>" },
  { name: "❓ FAQ: вдохновение", html: "<p><b>Вопрос:</b> Что вдохновило ваш номер?</p><p><b>Ответ:</b> Культура нашей страны и желание показать, что игра объединяет людей по всему миру.</p>" },
  { name: "❓ FAQ: подготовка", html: "<p><b>Вопрос:</b> Сколько вы готовились?</p><p><b>Ответ:</b> Две недели репетиций в Discord и десятки версий сценария в нашем редакторе!</p>" },
  { name: "🎬 Структура номера", html: "<h2>Акт I — Завязка</h2><p>[Описание сцены]</p><h2>Акт II — Кульминация</h2><p>[Текст презентера]</p><h2>Акт III — Финал</h2><p>[Финальная реплика]</p>" },
  { name: "🏁 Финальные слова", html: "<p>Спасибо вам, друзья! <b>Одно небо — одна сцена.</b> До встречи в следующем сезоне! 💙💛</p>" },
  { name: "🙏 Благодарность жюри", html: "<p>Отдельное спасибо жюри и зрителям за поддержку! Вы делаете этот мир ярче. 🎶</p>" },
];

function htmlToMd(html: string) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const walk = (n: Node, ordered = false, idx = { i: 0 }): string => {
    if (n.nodeType === 3) return n.textContent ?? "";
    if (n.nodeType !== 1) return "";
    const el = n as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const isList = tag === "ol" || tag === "ul";
    const inner = isList
      ? (() => {
          const c = { i: 0 };
          return Array.from(el.childNodes).map((x) => walk(x, tag === "ol", c)).join("");
        })()
      : Array.from(el.childNodes).map((x) => walk(x, ordered, idx)).join("");
    switch (tag) {
      case "b": case "strong": return `**${inner}**`;
      case "i": case "em": return `*${inner}*`;
      case "u": return `<u>${inner}</u>`;
      case "s": case "strike": return `~~${inner}~~`;
      case "h2": return `\n## ${inner}\n`;
      case "h3": return `\n### ${inner}\n`;
      case "p": case "div": return `\n${inner}\n`;
      case "br": return "\n";
      case "blockquote": return `\n> ${inner}\n`;
      case "li": idx.i++; return `${ordered ? `${idx.i}.` : "-"} ${inner.trim()}\n`;
      case "ul": case "ol": return `\n${inner}\n`;
      default: return inner;
    }
  };
  return walk(doc.body).replace(/\n{3,}/g, "\n\n").trim();
}

function download(name: string, text: string, mime: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: mime }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export default function ScriptsPage() {
  const { teamId } = useParams<{ teamId: string }>();
  const tid = Number(teamId);
  const { user, loading } = useAuth();
  const { locale } = useI18n();

  const [meta, setMeta] = useState<Meta | null>(null);
  const [err, setErr] = useState("");
  const [cur, setCur] = useState<Script | null>(null);
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [folderId, setFolderId] = useState<number | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [status, setStatus] = useState<Status>("saved");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [editors, setEditors] = useState<string[]>([]);
  const [lastEditor, setLastEditor] = useState("");
  const [remote, setRemote] = useState<Script | null>(null);
  const [revs, setRevs] = useState<Rev[]>([]);
  const [counts, setCounts] = useState({ words: 0, chars: 0 });
  const [panel, setPanel] = useState<null | "emoji" | "tpl" | "export" | "color">(null);
  const [preview, setPreview] = useState<{ html: string; size: number } | null>(null);
  const [showLeft, setShowLeft] = useState(false);
  const [showRight, setShowRight] = useState(false);
  const [toast, setToast] = useState("");
  const [newFolder, setNewFolder] = useState("");

  const editorRef = useRef<HTMLDivElement>(null);
  const dirty = useRef(false);
  const version = useRef(0);
  const savingRef = useRef(false);
  const pending = useRef<string | null>(null);

  // Контент вставляется после рендера (редактор монтируется только при выбранной листовке)
  useEffect(() => {
    if (pending.current !== null && editorRef.current) {
      editorRef.current.innerHTML = pending.current;
      pending.current = null;
      const txt = editorRef.current.innerText;
      setCounts({ chars: txt.length, words: txt.trim() ? txt.trim().split(/\s+/).length : 0 });
    }
  });

  const canWrite = !!meta?.canWrite;
  const flash = (m: string) => {
    setToast(m);
    setTimeout(() => setToast(""), 2000);
  };

  const loadMeta = useCallback(async () => {
    try {
      setMeta(await api<Meta>(`/api/teams/${tid}/scripts`));
    } catch (e) {
      setErr((e as Error).message);
    }
  }, [tid]);

  useEffect(() => {
    if (user) loadMeta();
  }, [user, loadMeta]);

  const updateCounts = () => {
    const txt = editorRef.current?.innerText ?? "";
    setCounts({ chars: txt.length, words: txt.trim() ? txt.trim().split(/\s+/).length : 0 });
  };
  const markDirty = () => {
    if (!canWrite) return;
    dirty.current = true;
    setStatus((s) => (s === "conflict" ? s : "dirty"));
    updateCounts();
  };

  const applyScript = useCallback((s: Script) => {
    setCur(s);
    setTitle(s.title);
    setTags(s.tags);
    setFolderId(s.folderId);
    version.current = s.version;
    pending.current = s.content;
    dirty.current = false;
    setRemote(null);
    setStatus("saved");
  }, []);

  const loadRevs = useCallback(async (sid: number) => {
    try {
      setRevs((await api<{ revisions: Rev[] }>(`/api/teams/${tid}/scripts/${sid}/revisions`)).revisions);
    } catch {
      /* ignore */
    }
  }, [tid]);

  const save = useCallback(
    async (force = false) => {
      if (!cur || !canWrite || savingRef.current) return;
      if (!dirty.current && !force) return;
      savingRef.current = true;
      setStatus("saving");
      try {
        const r = await api<{ version: number; updatedAt: string }>(`/api/teams/${tid}/scripts/${cur.id}`, {
          method: "PUT",
          body: { title, tags, folderId, content: editorRef.current?.innerHTML ?? "", baseVersion: version.current, force },
        });
        version.current = r.version;
        dirty.current = false;
        setStatus("saved");
        setSavedAt(new Date());
        setMeta((m) => m && { ...m, scripts: m.scripts.map((x) => (x.id === cur.id ? { ...x, title, tags, folderId, updatedAt: r.updatedAt } : x)) });
        loadRevs(cur.id);
      } catch (e) {
        const msg = (e as Error).message;
        if (msg.includes("изменён")) {
          setStatus("conflict");
          const s = await api<{ script: Script }>(`/api/teams/${tid}/scripts/${cur.id}`).catch(() => null);
          if (s?.script) setRemote(s.script);
        } else {
          setStatus("error");
          flash(msg);
        }
      } finally {
        savingRef.current = false;
      }
    },
    [cur, canWrite, tid, title, tags, folderId, loadRevs],
  );
  const saveRef = useRef(save);
  saveRef.current = save;

  // Автосохранение каждые 15 секунд
  useEffect(() => {
    const id = setInterval(() => saveRef.current(), 15_000);
    return () => clearInterval(id);
  }, []);

  // Совместное редактирование: опрос каждые 4 секунды (присутствие + чужие изменения)
  useEffect(() => {
    if (!cur) return;
    const id = setInterval(async () => {
      try {
        const r = await api<{ unchanged?: boolean; script?: Script; editors: string[]; lastEditor: string }>(`/api/teams/${tid}/scripts/${cur.id}?since=${version.current}`);
        setEditors(r.editors);
        setLastEditor(r.lastEditor);
        if (r.script && r.script.version !== version.current) {
          if (!dirty.current) {
            applyScript(r.script);
            flash(`✨ Документ обновлён: ${r.lastEditor}`);
            loadRevs(cur.id);
          } else {
            setRemote(r.script);
            setStatus("conflict");
          }
        }
      } catch {
        /* ignore */
      }
    }, 4000);
    return () => clearInterval(id);
  }, [cur, tid, applyScript, loadRevs]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    const vis = () => document.visibilityState === "hidden" && saveRef.current();
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  async function open(id: number) {
    if (cur?.id === id) return;
    await save();
    try {
      const r = await api<{ script: Script; editors: string[]; lastEditor: string }>(`/api/teams/${tid}/scripts/${id}`);
      applyScript(r.script);
      setEditors(r.editors);
      setLastEditor(r.lastEditor);
      loadRevs(id);
      setShowLeft(false);
    } catch (e) {
      flash((e as Error).message);
    }
  }

  async function createScript(fid: number | null) {
    try {
      const r = await api<{ script: Script }>(`/api/teams/${tid}/scripts`, { body: { title: "Новая листовка", folderId: fid, content: "<p><br></p>" } });
      await loadMeta();
      await open(r.script.id);
    } catch (e) {
      flash((e as Error).message);
    }
  }
  async function deleteScript(id: number) {
    if (!confirm("Удалить листовку безвозвратно?")) return;
    await api(`/api/teams/${tid}/scripts/${id}`, { method: "DELETE" });
    if (cur?.id === id) {
      setCur(null);
      dirty.current = false;
    }
    loadMeta();
  }
  async function addFolder() {
    if (!newFolder.trim()) return;
    try {
      await api(`/api/teams/${tid}/folders`, { body: { name: newFolder } });
      setNewFolder("");
      loadMeta();
    } catch (e) {
      flash((e as Error).message);
    }
  }

  const exec = (cmd: string, val?: string) => {
    if (!canWrite) return;
    editorRef.current?.focus();
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand(cmd, false, val);
    markDirty();
  };
  const insertHtml = (html: string) => {
    editorRef.current?.focus();
    document.execCommand("insertHTML", false, html);
    markDirty();
  };
  const insertText = (t: string) => {
    editorRef.current?.focus();
    document.execCommand("insertText", false, t);
    markDirty();
  };

  const plain = () => editorRef.current?.innerText ?? "";
  const copyAll = async () => {
    await navigator.clipboard?.writeText(plain());
    flash("📋 Скопировано в буфер обмена");
  };
  const fname = (ext: string) => `${title.replace(/[^\p{L}\p{N}_-]+/gu, "_") || "script"}.${ext}`;
  const exportAs = (kind: "txt" | "md" | "pdf") => {
    const html = editorRef.current?.innerHTML ?? "";
    if (kind === "txt") download(fname("txt"), `${title}\n\n${plain()}`, "text/plain;charset=utf-8");
    if (kind === "md") download(fname("md"), `# ${title}\n\n${htmlToMd(html)}\n`, "text/markdown;charset=utf-8");
    if (kind === "pdf") {
      const w = window.open("", "_blank");
      if (!w) return flash("Разрешите всплывающие окна для экспорта PDF");
      w.document.write(`<html><head><title>${title.replace(/</g, "&lt;")}</title><style>body{font-family:Inter,Arial,sans-serif;max-width:720px;margin:40px auto;line-height:1.7;color:#111}h1{color:#1a237e}</style></head><body><h1>${title.replace(/</g, "&lt;")}</h1>${html}<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`);
      w.document.close();
    }
    setPanel(null);
  };

  if (loading) return <Spinner />;
  if (!user)
    return (
      <Container>
        <div className="card p-8 text-center">
          <h2 className="text-xl font-extrabold">Редактор выступлений доступен участникам команды</h2>
          <Link href={`/login?next=/team/${tid}/scripts`} className="btn btn-primary mt-4">Войти</Link>
        </div>
      </Container>
    );
  if (err)
    return (
      <Container>
        <Alert kind="error">{err}</Alert>
        <Link href="/dashboard" className="btn btn-ghost mt-4">← В кабинет</Link>
      </Container>
    );
  if (!meta) return <Spinner />;

  const statusLabel = { saved: "✓ Сохранено", dirty: "● Есть несохранённые изменения", saving: "Сохранение…", conflict: "⚠ Конфликт версий", error: "✗ Ошибка сохранения" }[status];
  const statusColor = { saved: "text-emerald-500", dirty: "text-amber-500", saving: "text-muted", conflict: "text-red-500", error: "text-red-500" }[status];
  const roleNote = meta.role === "performer" ? "Презентер: просмотр и копирование в один клик" : meta.role === "staff" ? "Модератор/админ: полный доступ" : meta.role === "captain" ? "Капитан: полный контроль" : "Редактор: создание / редактирование / удаление";

  const Btn = ({ onClick, children, title: tt, active }: { onClick: () => void; children: React.ReactNode; title: string; active?: boolean }) => (
    <button type="button" title={tt} aria-label={tt} onMouseDown={(e) => e.preventDefault()} onClick={onClick} disabled={!canWrite} className={`btn btn-sm !min-h-9 !min-w-9 !px-2 ${active ? "btn-primary" : "btn-ghost"}`}>
      {children}
    </button>
  );

  const rootScripts = meta.scripts.filter((s) => !s.folderId);

  return (
    <div className="mx-auto max-w-[1500px] px-3 py-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Link href="/dashboard" className="btn btn-ghost btn-sm">← Кабинет</Link>
        <h1 className="text-xl font-extrabold sm:text-2xl">✍️ Редактор выступлений · {meta.team.name}</h1>
        <CountryLabel code={meta.team.countryCode} className="text-sm text-muted" />
        <span className="badge">{ROLE_LABELS[meta.role] ?? "Модератор"} · {roleNote}</span>
        <div className="ml-auto flex gap-2 lg:hidden">
          <button className="btn btn-ghost btn-sm" onClick={() => setShowLeft(!showLeft)}>📁 Файлы</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setShowRight(!showRight)}>ℹ️ Инфо</button>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-[250px_minmax(0,1fr)_290px]">
        {/* Левая панель — дерево листовок */}
        <aside className={`${showLeft ? "block" : "hidden"} card max-h-[78vh] overflow-auto p-3 lg:block`}>
          <div className="mb-2 flex items-center justify-between">
            <b className="text-sm">📁 Листовки</b>
            {canWrite && <button className="btn btn-primary btn-sm" onClick={() => createScript(null)}>+ Новая</button>}
          </div>
          {canWrite && (
            <div className="mb-3 flex gap-1">
              <input className="input !min-h-8 !py-1 text-sm" placeholder="Новая папка…" value={newFolder} onChange={(e) => setNewFolder(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addFolder()} />
              <button className="btn btn-ghost btn-sm" onClick={addFolder}>+</button>
            </div>
          )}
          <ul className="space-y-2 text-sm">
            {meta.folders.map((f) => (
              <li key={f.id}>
                <div className="group flex items-center justify-between rounded-lg bg-soft px-2 py-1.5 font-semibold">
                  <span>📂 {f.name}</span>
                  {canWrite && (
                    <span className="flex gap-1 opacity-60 group-hover:opacity-100">
                      <button title="Новая листовка в папке" onClick={() => createScript(f.id)}>＋</button>
                      <button title="Удалить папку" onClick={() => confirm(`Удалить папку «${f.name}»? Листовки сохранятся.`) && api(`/api/teams/${tid}/folders?folderId=${f.id}`, { method: "DELETE" }).then(loadMeta)}>✕</button>
                    </span>
                  )}
                </div>
                <ul className="ml-3 mt-1 space-y-0.5 border-l border-line pl-2">
                  {meta.scripts.filter((s) => s.folderId === f.id).map((s) => (
                    <ScriptRow key={s.id} s={s} active={cur?.id === s.id} onOpen={() => open(s.id)} onDelete={meta.canDelete ? () => deleteScript(s.id) : undefined} />
                  ))}
                </ul>
              </li>
            ))}
            {rootScripts.length > 0 && (
              <li>
                <div className="rounded-lg bg-soft px-2 py-1.5 font-semibold">📄 Без папки</div>
                <ul className="ml-3 mt-1 space-y-0.5 border-l border-line pl-2">
                  {rootScripts.map((s) => (
                    <ScriptRow key={s.id} s={s} active={cur?.id === s.id} onOpen={() => open(s.id)} onDelete={meta.canDelete ? () => deleteScript(s.id) : undefined} />
                  ))}
                </ul>
              </li>
            )}
            {meta.scripts.length === 0 && <li className="p-2 text-muted">Пока нет листовок{canWrite ? " — создайте первую!" : "."}</li>}
          </ul>
        </aside>

        {/* Центр — WYSIWYG */}
        <section className="card min-w-0 p-0">
          {!cur ? (
            <div className="grid min-h-[50vh] place-items-center p-8 text-center text-muted">
              <div>
                <div className="text-5xl">📝</div>
                <p className="mt-2">Выберите листовку слева{canWrite ? " или создайте новую" : ""}.</p>
              </div>
            </div>
          ) : (
            <>
              <div className="border-b border-line p-3">
                <input className="input !border-0 !bg-transparent !px-1 !text-xl !font-extrabold !shadow-none" value={title} readOnly={!canWrite} onChange={(e) => { setTitle(e.target.value); markDirty(); }} placeholder="Название выступления" />
                {canWrite && (
                  <div className="relative mt-2 flex flex-wrap items-center gap-1">
                    <Btn title="Жирный" onClick={() => exec("bold")}><b>B</b></Btn>
                    <Btn title="Курсив" onClick={() => exec("italic")}><i>I</i></Btn>
                    <Btn title="Подчёркнутый" onClick={() => exec("underline")}><u>U</u></Btn>
                    <Btn title="Зачёркнутый" onClick={() => exec("strikeThrough")}><s>S</s></Btn>
                    <Btn title="Заголовок" onClick={() => exec("formatBlock", "h2")}>H</Btn>
                    <Btn title="Список" onClick={() => exec("insertUnorderedList")}>•≡</Btn>
                    <Btn title="Нумерованный список" onClick={() => exec("insertOrderedList")}>1.</Btn>
                    <Btn title="Цитата" onClick={() => exec("formatBlock", "blockquote")}>❝</Btn>
                    <Btn title="Очистить формат" onClick={() => exec("removeFormat")}>⌫</Btn>
                    <Btn title="Цвет текста" active={panel === "color"} onClick={() => setPanel(panel === "color" ? null : "color")}>🎨</Btn>
                    <Btn title="Эмодзи и символы" active={panel === "emoji"} onClick={() => setPanel(panel === "emoji" ? null : "emoji")}>😊</Btn>
                    <Btn title="Шаблоны" active={panel === "tpl"} onClick={() => setPanel(panel === "tpl" ? null : "tpl")}>📋 Шаблоны</Btn>
                    <span className="mx-1 h-6 w-px bg-line" />
                    <button className="btn btn-ghost btn-sm" onClick={() => setPreview({ html: editorRef.current?.innerHTML ?? "", size: 28 })}>👁 Предпросмотр</button>
                    <button className={`btn btn-sm ${panel === "export" ? "btn-primary" : "btn-ghost"}`} onClick={() => setPanel(panel === "export" ? null : "export")}>⬇ Экспорт</button>
                    <AnimatePresence>
                      {panel && (
                        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card absolute left-0 top-full z-30 mt-2 w-full max-w-md p-3 shadow-2xl">
                          {panel === "color" && (
                            <div className="flex flex-wrap items-center gap-2">
                              {COLORS.map((c) => (
                                <button key={c} onMouseDown={(e) => e.preventDefault()} onClick={() => exec("foreColor", c)} className="h-8 w-8 rounded-full border border-line" style={{ background: c }} aria-label={c} />
                              ))}
                              <input type="color" aria-label="Свой цвет" onChange={(e) => exec("foreColor", e.target.value)} className="h-8 w-10 cursor-pointer" />
                            </div>
                          )}
                          {panel === "emoji" && (
                            <div>
                              <div className="flex flex-wrap gap-1">
                                {EMOJIS.map((e) => <button key={e} onMouseDown={(ev) => ev.preventDefault()} onClick={() => insertText(e)} className="rounded-lg p-1.5 text-xl hover:bg-soft">{e}</button>)}
                              </div>
                              <div className="mt-2 flex flex-wrap gap-1 border-t border-line pt-2">
                                {SYMBOLS.map((e) => <button key={e} onMouseDown={(ev) => ev.preventDefault()} onClick={() => insertText(e)} className="min-w-8 rounded-lg p-1.5 text-lg hover:bg-soft">{e}</button>)}
                              </div>
                            </div>
                          )}
                          {panel === "tpl" && (
                            <ul className="space-y-1">
                              {TEMPLATES.map((tp) => (
                                <li key={tp.name}><button onMouseDown={(e) => e.preventDefault()} onClick={() => { insertHtml(tp.html); setPanel(null); }} className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-soft">{tp.name}</button></li>
                              ))}
                            </ul>
                          )}
                          {panel === "export" && (
                            <div className="grid grid-cols-3 gap-2">
                              <button className="btn btn-ghost" onClick={() => exportAs("txt")}>TXT</button>
                              <button className="btn btn-ghost" onClick={() => exportAs("md")}>Markdown</button>
                              <button className="btn btn-ghost" onClick={() => exportAs("pdf")}>PDF</button>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
                {!canWrite && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button className="btn btn-gold btn-sm" onClick={copyAll}>📋 Скопировать текст</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setPreview({ html: editorRef.current?.innerHTML ?? "", size: 28 })}>👁 Режим суфлёра</button>
                    <span className="self-center text-xs text-muted">Клик по абзацу копирует его в один клик</span>
                  </div>
                )}
              </div>

              {status === "conflict" && remote && (
                <div className="m-3"><Alert kind="error">
                  <div>⚠ Документ изменён другим участником (версия {remote.version}), а у вас есть несохранённые правки.</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button className="btn btn-sm btn-primary" onClick={() => applyScript(remote)}>Загрузить их версию</button>
                    <button className="btn btn-sm btn-danger" onClick={() => { version.current = remote.version; setRemote(null); save(true); }}>Перезаписать моей</button>
                  </div>
                </Alert></div>
              )}

              <div
                ref={editorRef}
                className="editor-area p-4 sm:p-6"
                contentEditable={canWrite}
                suppressContentEditableWarning
                spellCheck
                onInput={markDirty}
                onPaste={(e) => {
                  if (!canWrite) return;
                  e.preventDefault();
                  document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
                }}
                onClick={(e) => {
                  if (canWrite) return;
                  const block = (e.target as HTMLElement).closest("p,li,h2,h3,blockquote,div:not(.editor-area)") as HTMLElement | null;
                  if (block && block !== editorRef.current) {
                    navigator.clipboard?.writeText(block.innerText);
                    flash("📋 Абзац скопирован");
                  }
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs text-muted">
                <span className={`font-semibold ${statusColor}`}>{statusLabel}{savedAt && status === "saved" ? ` · ${savedAt.toLocaleTimeString()}` : ""}</span>
                <span>{counts.words} слов · {counts.chars} символов · автосохранение каждые 15 с</span>
              </div>
            </>
          )}
        </section>

        {/* Правая панель — метаданные */}
        <aside className={`${showRight ? "block" : "hidden"} card max-h-[78vh] space-y-4 overflow-auto p-3 text-sm lg:block`}>
          <b>ℹ️ Метаданные</b>
          {cur ? (
            <>
              <dl className="space-y-1.5">
                <div className="flex justify-between"><dt className="text-muted">Автор</dt><dd className="font-semibold">{cur.authorName}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Создано</dt><dd>{fmtDate(cur.createdAt, locale, { dateStyle: "medium" })}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Изменено</dt><dd>{fmtDate(cur.updatedAt, locale)}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Версия</dt><dd>v{version.current}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Посл. правка</dt><dd className="font-semibold">{lastEditor}</dd></div>
              </dl>
              <div className={`rounded-xl p-2 ${editors.length ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-soft text-muted"}`}>
                {editors.length ? `🟢 Сейчас в документе: ${editors.join(", ")}` : "👤 Вы одни в документе"}
                <div className="text-[11px] opacity-70">Совместное редактирование: синхронизация каждые 4 с</div>
              </div>
              <div>
                <label className="label">Папка</label>
                <select className="input !min-h-9" disabled={!canWrite} value={folderId ?? ""} onChange={(e) => { setFolderId(e.target.value ? Number(e.target.value) : null); markDirty(); }}>
                  <option value="">— без папки —</option>
                  {meta.folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Теги</label>
                <div className="flex flex-wrap gap-1">
                  {tags.map((tg) => (
                    <span key={tg} className="badge">#{tg}{canWrite && <button className="ml-1" onClick={() => { setTags(tags.filter((x) => x !== tg)); markDirty(); }}>×</button>}</span>
                  ))}
                </div>
                {canWrite && (
                  <input className="input mt-2 !min-h-9" placeholder="Новый тег + Enter" value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => {
                    if (e.key === "Enter" && tagInput.trim()) {
                      const v = tagInput.trim().replace(/^#/, "").slice(0, 24);
                      if (!tags.includes(v) && tags.length < 10) { setTags([...tags, v]); markDirty(); }
                      setTagInput("");
                    }
                  }} />
                )}
              </div>
              <div>
                <b>🕘 История изменений</b>
                <ul className="mt-2 max-h-64 space-y-1.5 overflow-auto">
                  {revs.map((r) => (
                    <li key={r.id} className="rounded-lg bg-soft p-2">
                      <div className="flex justify-between gap-2"><b>{r.userName}</b><span className="text-xs text-muted">v{r.version}</span></div>
                      <div className="text-xs text-muted">{r.summary} · {fmtDate(r.createdAt, locale)}</div>
                      {canWrite && (
                        <button className="mt-1 text-xs font-semibold text-ink underline" onClick={() => {
                          if (!confirm("Восстановить эту версию? Текущий текст будет заменён (его можно вернуть через историю).")) return;
                          if (editorRef.current) editorRef.current.innerHTML = r.content;
                          markDirty();
                        }}>Восстановить</button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <p className="text-muted">Выберите листовку, чтобы увидеть детали.</p>
          )}
          <div className="rounded-xl border border-line p-2 text-xs text-muted">
            <b>Права доступа</b>
            <ul className="mt-1 list-disc pl-4">
              <li>Капитан — полный контроль</li>
              <li>Редакторы — создание, правка, удаление</li>
              <li>Презентеры — просмотр и копирование</li>
            </ul>
          </div>
        </aside>
      </div>

      {toast && <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-white shadow-2xl">{toast}</div>}

      <AnimatePresence>
        {preview && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] overflow-auto bg-[#080b3a] text-white">
            <div className="sticky top-0 flex items-center justify-between gap-2 bg-black/40 p-3 backdrop-blur">
              <b className="truncate">🎬 {title}</b>
              <div className="flex gap-2">
                <button className="btn btn-glass btn-sm" onClick={() => setPreview({ ...preview, size: Math.max(16, preview.size - 4) })}>A−</button>
                <button className="btn btn-glass btn-sm" onClick={() => setPreview({ ...preview, size: Math.min(64, preview.size + 4) })}>A+</button>
                <button className="btn btn-gold btn-sm" onClick={() => setPreview(null)}>Закрыть ✕</button>
              </div>
            </div>
            <div className="editor-area mx-auto max-w-3xl px-6 py-10 text-center" style={{ fontSize: preview.size }} dangerouslySetInnerHTML={{ __html: preview.html }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ScriptRow({ s, active, onOpen, onDelete }: { s: Item; active: boolean; onOpen: () => void; onDelete?: () => void }) {
  return (
    <li className={`group flex items-center justify-between rounded-lg px-2 py-1.5 ${active ? "bg-brand text-white dark:bg-gold dark:text-brand" : "hover:bg-soft"}`}>
      <button className="min-w-0 flex-1 truncate text-left" onClick={onOpen}>📝 {s.title}</button>
      {onDelete && <button title="Удалить" className="ml-1 opacity-0 group-hover:opacity-100" onClick={onDelete}>🗑</button>}
    </li>
  );
}
