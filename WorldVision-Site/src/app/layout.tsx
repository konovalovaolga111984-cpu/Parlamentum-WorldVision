import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import Providers from "@/components/Providers";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: { default: "Parlamentum WorldVision — Объединяя мир через игру", template: "%s · WorldVision" },
  description:
    "Международный культурно-развлекательный чемпионат внутри MMO-игры Parlamentum. Команды из разных стран соревнуются в креативности, артистизме и командной работе.",
  manifest: "/manifest.webmanifest",
  openGraph: { title: "Parlamentum WorldVision", description: "Объединяя мир через игру", type: "website" },
  icons: { icon: "/icon.svg", apple: "/icon-512.png" },
};

export const viewport: Viewport = {
  themeColor: "#1a237e",
  width: "device-width",
  initialScale: 1,
};

const themeScript = `try{var t=localStorage.getItem('wv_theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen antialiased">
        <Providers>
          <Header />
          <main>{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
