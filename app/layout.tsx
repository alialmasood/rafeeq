import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Tajawal, Cairo } from "next/font/google";
import { PWARegister } from "@/components/pwa/PWARegister";
import { PWAInstallPrompt } from "@/components/pwa/PWAInstallPrompt";
import { BackgroundNotificationPusher } from "@/components/pwa/BackgroundNotificationPusher";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const tajawal = Tajawal({
  variable: "--font-tajawal",
  subsets: ["arabic"],
  weight: ["400", "500", "700", "800"],
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "رفيق | تطبيقك الرفيق الأمثل",
  description: "مرافق شخصي ومهام ذكي — نظّم مهامك وتابع تقدّمك",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "رفيق",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    apple: "/rafeeq-logo.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0E4A8A",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${tajawal.variable} ${cairo.variable} antialiased font-[family-name:var(--font-cairo)]`}
      >
        <PWARegister />
        <PWAInstallPrompt />
        <BackgroundNotificationPusher />
        {children}
      </body>
    </html>
  );
}
