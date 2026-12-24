"use client";

import Link from "next/link";
import { Logo } from "@/components/ui";
import { useI18n } from "@/components/Providers";

export default function Footer() {
  const { t } = useI18n();
  return (
    <footer className="hero-bg mt-16 text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light size={42} />
          <p className="mt-3 max-w-md text-sm text-white/70">{t("footer.tagline")}. Parlamentum WorldVision — международное культурно-развлекательное соревнование команд из всех уголков мира.</p>
        </div>
        <div className="text-sm">
          <b className="text-gold">Разделы</b>
          <ul className="mt-2 space-y-1.5 text-white/80">
            <li><Link href="/leaderboard">{t("nav.leaderboard")}</Link></li>
            <li><Link href="/schedule">{t("nav.schedule")}</Link></li>
            <li><Link href="/vote">{t("nav.vote")}</Link></li>
            <li><Link href="/archive">{t("nav.archive")}</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <b className="text-gold">Помощь</b>
          <ul className="mt-2 space-y-1.5 text-white/80">
            <li><Link href="/rules">{t("nav.rules")}</Link></li>
            <li><Link href="/rules#faq">FAQ</Link></li>
            <li><Link href="/rules#report">Сообщить о проблеме</Link></li>
            <li><a href="mailto:worldvision@parlamentum.example">Контакты</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">© {new Date().getFullYear()} Parlamentum WorldVision · Объединяя мир через игру</div>
    </footer>
  );
}
