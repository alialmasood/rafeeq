"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Sparkles } from "lucide-react";
import Image from "next/image";

const STORAGE_KEY = "rafeeq-pwa-prompt-dismissed";

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as { standalone?: boolean }).standalone === true
  );
}

function isIOS(): boolean {
  if (typeof window === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function PWAInstallPrompt() {
  const pathname = usePathname();
  const [show, setShow] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<{ prompt: () => Promise<{ outcome: string }> } | null>(null);
  const [installing, setInstalling] = useState(false);

  const isHomePage = pathname === "/";

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isStandalone()) return;
    const forceShow = new URLSearchParams(window.location.search).get("pwa-prompt") === "1";
    if (!forceShow && isHomePage) return;
    if (!forceShow && localStorage.getItem(STORAGE_KEY)) return;

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as unknown as { prompt: () => Promise<{ outcome: string }> });
      setShow(true);
    };

    window.addEventListener("beforeinstallprompt", handler);

    if (isIOS() || forceShow) {
      const delay = forceShow ? 800 : 2000;
      const timer = setTimeout(() => setShow(true), delay);
      return () => {
        window.removeEventListener("beforeinstallprompt", handler);
        clearTimeout(timer);
      };
    }

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [isHomePage]);

  const handleInstall = async () => {
    if (deferredPrompt) {
      setInstalling(true);
      try {
        const { outcome } = await deferredPrompt.prompt();
        if (outcome === "accepted") localStorage.setItem(STORAGE_KEY, "1");
        setShow(false);
      } catch {
        /* عرض التوجيهات اليدوية أدناه */
      } finally {
        setInstalling(false);
      }
    } else if (isIOS()) {
      localStorage.setItem(STORAGE_KEY, "1");
      setShow(false);
    } else {
      localStorage.setItem(STORAGE_KEY, "1");
      setShow(false);
    }
  };


  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] flex items-end justify-center p-4 sm:items-center sm:p-6"
          dir="rtl"
        >
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            aria-hidden
          />
          <motion.div
            initial={{ y: 80, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 80, opacity: 0, scale: 0.95 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="relative w-full max-w-md rounded-3xl bg-white shadow-2xl overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-br from-[#0E4A8A] via-[#1E5C8D] to-[#29B6F6]/80" />
            <div className="relative px-6 pt-8 pb-6">
              <div className="flex flex-col items-center text-center">
                <div className="relative -mt-2 mb-4">
                  <div className="w-20 h-20 rounded-2xl bg-white/95 shadow-lg flex items-center justify-center overflow-hidden">
                    <Image
                      src="/rafeeq-logo.png"
                      alt="رفيق"
                      width={64}
                      height={64}
                      className="object-contain"
                    />
                  </div>
                  <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-amber-400 flex items-center justify-center">
                    <Sparkles className="h-4 w-4 text-amber-900" strokeWidth={2.5} />
                  </span>
                </div>

                <h2 className="text-xl font-bold text-[#15314B] mb-2">
                  ثبّت رفيق على جهازك
                </h2>
                <p className="text-[15px] text-[#64748B] leading-relaxed mb-5 max-w-[280px]">
                  استمتع بتجربة أسرع وإشعارات التذكير واستخدام رفيق دون إنترنت. أضفه للشاشة الرئيسية بضغطة واحدة ✨
                </p>

                <div className="flex flex-col gap-3 w-full">
                  {isIOS() && (
                    <div className="rounded-xl bg-[#EAF7FD] border border-[#0E4A8A]/20 px-4 py-3 text-[13px] text-[#15314B] text-center">
                      في Safari: انقر <span className="font-bold text-[#0E4A8A]">مشاركة</span> ثم اختر <span className="font-bold text-[#0E4A8A]">إضافة إلى الشاشة الرئيسية</span>
                    </div>
                  )}

                  {!deferredPrompt && !isIOS() && (
                    <div className="rounded-xl bg-[#FFF7ED] border border-amber-200 px-4 py-3 text-[13px] text-[#15314B] text-center space-y-1">
                      <p className="font-semibold text-amber-800">التثبيت من المتصفح:</p>
                      <p className="text-[#64748B]">
                        في Chrome أو Edge: انقر القائمة (⋮) أعلى اليمين ثم اختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية. أو ابحث عن أيقونة التثبيت في شريط العناوين.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleInstall}
                    disabled={installing}
                    className="flex items-center justify-center gap-2 w-full rounded-2xl bg-[#0E4A8A] py-3.5 px-5 text-[16px] font-bold text-white shadow-lg shadow-[#0E4A8A]/30 hover:bg-[#0c3d73] active:scale-[0.98] transition-all disabled:opacity-70"
                  >
                    {installing ? (
                      <span className="inline-block w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : isIOS() ? (
                      "فهمت، سأثبّته"
                    ) : !deferredPrompt ? (
                      "فهمت، سأثبّته من المتصفح"
                    ) : (
                      <>
                        <Download className="h-5 w-5" strokeWidth={2.5} />
                        ثبّت التطبيق الآن
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
