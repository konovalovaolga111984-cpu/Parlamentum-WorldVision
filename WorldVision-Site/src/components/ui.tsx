"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { flag } from "@/lib/countries";
import { useI18n } from "@/components/Providers";

export function Logo({ size = 36, text = true, light = false }: { size?: number; text?: boolean; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
        <circle cx="24" cy="24" r="21" fill="#1a237e" stroke="#ffd700" strokeWidth="2.5" />
        <ellipse cx="24" cy="24" rx="9" ry="21" fill="none" stroke="#ffd700" strokeOpacity=".55" />
        <path d="M3.5 24h41M6 14h36M6 34h36" stroke="#ffd700" strokeOpacity=".4" fill="none" />
        <rect x="20" y="10" width="8" height="15" rx="4" fill="#ffd700" />
        <path d="M15.5 22a8.5 8.5 0 0 0 17 0M24 30.5V37M19 37h10" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
        <circle cx="38" cy="10" r="3.2" fill="#ff4081" />
      </svg>
      {text && (
        <span className={`text-lg font-extrabold tracking-tight leading-none ${light ? "text-white" : "text-brand dark:text-white"}`}>
          World<span className={light ? "text-gold" : "text-accent"}>Vision</span>
        </span>
      )}
    </span>
  );
}

export function Flag({ code, className = "" }: { code: string; className?: string }) {
  return (
    <span className={className} role="img" aria-label={code}>
      {flag(code)}
    </span>
  );
}

export function CountryLabel({ code, className = "" }: { code: string; className?: string }) {
  const { country } = useI18n();
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="text-lg leading-none">{flag(code)}</span>
      <span>{country(code)}</span>
    </span>
  );
}

const GRADS = [
  ["#1a237e", "#3949ab"],
  ["#ad1457", "#ff4081"],
  ["#00695c", "#26a69a"],
  ["#e65100", "#ffb300"],
  ["#4a148c", "#8e24aa"],
  ["#01579b", "#29b6f6"],
  ["#b71c1c", "#ef5350"],
];
export function TeamAvatar({ name, size = 44 }: { name: string; size?: number }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b] = GRADS[h % GRADS.length];
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      className="inline-grid shrink-0 place-items-center rounded-2xl font-extrabold text-white shadow-md ring-2 ring-gold/70"
      style={{ width: size, height: size, background: `linear-gradient(135deg, ${a}, ${b})`, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  );
}

export function Stars({ n, max = 5 }: { n: number; max?: number }) {
  return (
    <span className="whitespace-nowrap text-sm" aria-label={`${n}/${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < n ? "text-gold drop-shadow" : "text-line"}>
          ★
        </span>
      ))}
    </span>
  );
}

export function Trend({ v }: { v: number }) {
  if (v > 0) return <span className="font-bold text-emerald-500">▲ {v}</span>;
  if (v < 0) return <span className="font-bold text-red-500">▼ {Math.abs(v)}</span>;
  return <span className="text-muted">—</span>;
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-muted">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-gold" />
      {label}
    </div>
  );
}

export function PageHero({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <section className="hero-bg relative overflow-hidden text-white">
      <div className="stars absolute inset-0" />
      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:py-14">
        <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-extrabold tracking-tight sm:text-5xl">
          {title}
        </motion.h1>
        {sub && <p className="mt-3 max-w-3xl text-white/80">{sub}</p>}
        {children && <div className="mt-5">{children}</div>}
      </div>
    </section>
  );
}

export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto max-w-7xl px-4 py-8 ${className}`}>{children}</div>;
}

export function useCountdown(target: string | Date | null | undefined) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!target || now === null) return { d: 0, h: 0, m: 0, s: 0, done: false, ready: false };
  const diff = Math.max(0, new Date(target).getTime() - now);
  return {
    d: Math.floor(diff / 86400000),
    h: Math.floor(diff / 3600000) % 24,
    m: Math.floor(diff / 60000) % 60,
    s: Math.floor(diff / 1000) % 60,
    done: diff === 0,
    ready: true,
  };
}

export function ShareButtons({ path, text }: { path: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${location.origin}${path}` : path;
  const u = encodeURIComponent(url);
  const tx = encodeURIComponent(text);
  const links = [
    { n: "Twitter / X", href: `https://twitter.com/intent/tweet?url=${u}&text=${tx}`, c: "#111" },
    { n: "Telegram", href: `https://t.me/share/url?url=${u}&text=${tx}`, c: "#229ed9" },
    { n: "VK", href: `https://vk.com/share.php?url=${u}&title=${tx}`, c: "#0077ff" },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      {links.map((l) => (
        <a key={l.n} href={l.href} target="_blank" rel="noopener noreferrer" className="btn btn-sm text-white" style={{ background: l.c }}>
          {l.n}
        </a>
      ))}
      <button
        className="btn btn-sm text-white"
        style={{ background: "#5865f2" }}
        onClick={() => {
          navigator.clipboard?.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
      >
        {copied ? "✓ Ссылка скопирована" : "Discord (копировать)"}
      </button>
    </div>
  );
}

export function Alert({ kind = "info", children }: { kind?: "info" | "error" | "success"; children: ReactNode }) {
  const c = { info: "bg-soft text-ink", error: "bg-red-500/10 text-red-600 dark:text-red-400", success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" }[kind];
  return <div className={`rounded-xl px-4 py-3 text-sm font-medium ${c}`}>{children}</div>;
}
