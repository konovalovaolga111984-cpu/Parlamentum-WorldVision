"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import {
  Bars3Icon,
  XMarkIcon,
  SunIcon,
  MoonIcon,
  MagnifyingGlassIcon,
  BellIcon,
  LanguageIcon,
} from "@heroicons/react/24/outline";
import { Logo, Flag, TeamAvatar } from "@/components/ui";
import { useAuth, useI18n } from "@/components/Providers";
import { LOCALES } from "@/lib/dict";
import { COUNTRIES } from "@/lib/countries";
import { api } from "@/lib/client";

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  return (
    <button
      aria-label="Theme"
      className="btn btn-ghost !min-h-10 !px-2.5"
      onClick={() => {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle("dark", next);
        localStorage.setItem("wv_theme", next ? "dark" : "light");
      }}
    >
      {dark ? <SunIcon className="h-5 w-5" /> : <MoonIcon className="h-5 w-5" />}
    </button>
  );
}

function LangMenu() {
  const { locale, setLocale } = useI18n();
  return (
    <Menu as="div" className="relative">
      <MenuButton className="btn btn-ghost !min-h-10 !px-2.5" aria-label="Language">
        <LanguageIcon className="h-5 w-5" />
        <span className="hidden text-xs sm:inline">{LOCALES.find((l) => l.code === locale)?.short}</span>
      </MenuButton>
      <MenuItems className="card absolute right-0 z-50 mt-2 w-40 p-1 shadow-xl focus:outline-none">
        {LOCALES.map((l) => (
          <MenuItem key={l.code}>
            <button
              onClick={() => setLocale(l.code)}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm data-[focus]:bg-soft ${l.code === locale ? "font-bold text-ink" : ""}`}
            >
              {l.label}
            </button>
          </MenuItem>
        ))}
      </MenuItems>
    </Menu>
  );
}

type Notif = { id: number; title: string; body: string; link: string | null; read: boolean; createdAt: string };

function Bell() {
  const [items, setItems] = useState<Notif[]>([]);
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState<string>("default");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof Notification !== "undefined") setPerm(Notification.permission);
    let stop = false;
    const load = async () => {
      try {
        const r = await api<{ items: Notif[] }>("/api/notifications");
        if (stop) return;
        setItems(r.items);
        const seen = Number(localStorage.getItem("wv_seen_notif") || 0);
        const fresh = r.items.filter((n) => !n.read && n.id > seen);
        if (fresh.length && typeof Notification !== "undefined" && Notification.permission === "granted") {
          fresh.forEach((n) => new Notification(n.title, { body: n.body, icon: "/icon-512.png" }));
        }
        if (r.items.length) localStorage.setItem("wv_seen_notif", String(Math.max(...r.items.map((n) => n.id))));
      } catch {
        /* ignore */
      }
    };
    load();
    const id = setInterval(load, 60_000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const unread = items.filter((n) => !n.read).length;
  return (
    <div className="relative" ref={ref}>
      <button
        aria-label="Notifications"
        className="btn btn-ghost relative !min-h-10 !px-2.5"
        onClick={() => {
          setOpen(!open);
          if (!open && unread) api("/api/notifications", { body: { readAll: true } }).then(() => setItems((p) => p.map((n) => ({ ...n, read: true }))));
        }}
      >
        <BellIcon className="h-5 w-5" />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">{unread}</span>}
      </button>
      {open && (
        <div className="card absolute right-0 z-50 mt-2 max-h-96 w-80 max-w-[90vw] overflow-auto p-2 shadow-xl">
          <div className="flex items-center justify-between px-2 py-1">
            <b className="text-sm">Уведомления</b>
            {perm !== "granted" && typeof Notification !== "undefined" && (
              <button className="text-xs font-semibold text-accent" onClick={() => Notification.requestPermission().then(setPerm)}>
                Включить push
              </button>
            )}
          </div>
          {items.length === 0 && <p className="p-3 text-sm text-muted">Пока ничего нового</p>}
          {items.map((n) => (
            <Link key={n.id} href={n.link || "#"} onClick={() => setOpen(false)} className="block rounded-lg p-2 hover:bg-soft">
              <div className="text-sm font-semibold">{n.title}</div>
              <div className="text-xs text-muted">{n.body}</div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

type SearchRes = {
  teams: { id: number; name: string; countryCode: string }[];
  players: { nickname: string; role: string; teamId: number; teamName: string }[];
};

function SearchBox({ onNavigate }: { onNavigate?: () => void }) {
  const { t, country, locale } = useI18n();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [res, setRes] = useState<SearchRes | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setRes(null);
      return;
    }
    const id = setTimeout(() => {
      api<SearchRes>(`/api/search?q=${encodeURIComponent(q.trim())}`).then(setRes).catch(() => {});
    }, 250);
    return () => clearTimeout(id);
  }, [q]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const countries = q.trim().length >= 2 ? COUNTRIES.filter((c) => country(c.code).toLowerCase().includes(q.trim().toLowerCase())).slice(0, 4) : [];
  void locale;
  const go = (href: string) => {
    setOpen(false);
    setQ("");
    onNavigate?.();
    router.push(href);
  };
  return (
    <div className="relative w-full" ref={ref}>
      <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        className="input !min-h-10 !pl-9 !text-sm"
        placeholder={t("common.search")}
        value={q}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
      />
      {open && q.trim().length >= 2 && (
        <div className="card absolute left-0 right-0 z-50 mt-2 max-h-96 overflow-auto p-2 shadow-xl lg:w-96">
          {countries.map((c) => (
            <button key={c.code} onClick={() => go(`/leaderboard?country=${c.code}`)} className="flex w-full items-center gap-2 rounded-lg p-2 text-left text-sm hover:bg-soft">
              <Flag code={c.code} className="text-lg" /> {country(c.code)}
            </button>
          ))}
          {res?.teams.map((tm) => (
            <button key={tm.id} onClick={() => go(`/leaderboard?q=${encodeURIComponent(tm.name)}`)} className="flex w-full items-center gap-2 rounded-lg p-2 text-left text-sm hover:bg-soft">
              <TeamAvatar name={tm.name} size={26} /> <b>{tm.name}</b> <Flag code={tm.countryCode} />
            </button>
          ))}
          {res?.players.map((p, i) => (
            <button key={i} onClick={() => go(`/leaderboard?q=${encodeURIComponent(p.teamName)}`)} className="flex w-full items-center gap-2 rounded-lg p-2 text-left text-sm hover:bg-soft">
              👤 <b>{p.nickname}</b> <span className="text-muted">· {p.teamName}</span>
            </button>
          ))}
          {!countries.length && res && !res.teams.length && !res.players.length && <p className="p-3 text-sm text-muted">Ничего не найдено</p>}
        </div>
      )}
    </div>
  );
}

export default function Header() {
  const { t } = useI18n();
  const { user, memberships, logout } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const links = [
    { href: "/", label: t("nav.home") },
    { href: "/leaderboard", label: t("nav.leaderboard") },
    { href: "/schedule", label: t("nav.schedule") },
    { href: "/vote", label: t("nav.vote") },
    { href: "/archive", label: t("nav.archive") },
    { href: "/rules", label: t("nav.rules") },
  ];
  if (user) links.push({ href: "/dashboard", label: t("nav.dashboard") });
  if (user && (user.role === "admin" || user.role === "moderator")) links.push({ href: "/admin", label: t("nav.admin") });
  const active = (h: string) => (h === "/" ? pathname === "/" : pathname.startsWith(h));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-card/85 backdrop-blur-lg">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5">
        <Link href="/" aria-label="WorldVision">
          <Logo />
        </Link>
        <nav className="ml-4 hidden items-center gap-0.5 xl:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition hover:bg-soft ${active(l.href) ? "bg-soft text-ink" : "text-muted"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden w-64 xl:block">
          <SearchBox />
        </div>
        <div className="ml-auto flex items-center gap-1.5 xl:ml-0">
          <LangMenu />
          <ThemeToggle />
          {user && <Bell />}
          {user ? (
            <Menu as="div" className="relative">
              <MenuButton className="btn btn-primary !min-h-10 !px-3">
                <span className="max-w-24 truncate">{user.nickname}</span>
              </MenuButton>
              <MenuItems className="card absolute right-0 z-50 mt-2 w-60 p-1 shadow-xl focus:outline-none">
                <div className="px-3 py-2 text-xs text-muted">
                  {user.email}
                  <br />
                  Роль: <b>{user.role}</b>
                </div>
                <MenuItem>
                  <Link href="/profile" className="block rounded-lg px-3 py-2 text-sm data-[focus]:bg-soft">
                    {t("nav.profile")}
                  </Link>
                </MenuItem>
                <MenuItem>
                  <Link href="/dashboard" className="block rounded-lg px-3 py-2 text-sm data-[focus]:bg-soft">
                    {t("nav.dashboard")}
                  </Link>
                </MenuItem>
                {memberships.filter((m) => m.status !== "blocked").map((m) => (
                  <MenuItem key={m.teamId}>
                    <Link href={`/team/${m.teamId}/scripts`} className="block rounded-lg px-3 py-2 text-sm data-[focus]:bg-soft">
                      ✍️ {t("nav.scripts")}: {m.teamName}
                    </Link>
                  </MenuItem>
                ))}
                <MenuItem>
                  <button onClick={() => logout()} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-500 data-[focus]:bg-soft">
                    {t("nav.logout")}
                  </button>
                </MenuItem>
              </MenuItems>
            </Menu>
          ) : (
            <Link href="/login" className="btn btn-primary !min-h-10">
              {t("nav.login")}
            </Link>
          )}
          <button className="btn btn-ghost !min-h-10 !px-2.5 xl:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <XMarkIcon className="h-5 w-5" /> : <Bars3Icon className="h-5 w-5" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-line xl:hidden">
            <div className="space-y-1 p-4">
              <SearchBox onNavigate={() => setOpen(false)} />
              {[...links, { href: "/register", label: t("nav.register") }].map((l) => (
                <Link key={l.href} href={l.href} className={`block rounded-xl px-4 py-3 text-base font-semibold ${active(l.href) ? "bg-soft text-ink" : ""}`}>
                  {l.label}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
