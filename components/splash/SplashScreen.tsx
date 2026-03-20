"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { AnimatedLogo } from "./AnimatedLogo";
import { TaglineSection } from "./TaglineSection";
import { LoadingSection } from "./LoadingSection";
import { SPLASH_CONFIG } from "@/lib/splash-config";

type Phase = "logo" | "tagline" | "loading" | "exit";

export function SplashScreen() {
  const [phase, setPhase] = useState<Phase>("logo");
  const [loadingProgress, setLoadingProgress] = useState(0);
  const hasNavigated = useRef(false);
  /** مؤقت الانتقال — لا يُلغى عند تغيير الـ phase وإلا لن يحدث الانتقال */
  const navigateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const {
      logoAppearDuration,
      delayAfterLogo,
      taglineAppearDuration,
      taglineStayDuration,
      loadingProgressDuration,
      exitTransitionDuration,
    } = SPLASH_CONFIG;

    const t1 = logoAppearDuration + delayAfterLogo;
    const t2 = t1 + taglineAppearDuration + taglineStayDuration;

    const toTagline = setTimeout(() => setPhase("tagline"), t1);
    const toLoading = setTimeout(() => setPhase("loading"), t2);

    /** عند انتهاء مدة التحميل: عرض حركة الخروج ثم الانتقال — بالزمن فقط لضمان التنفيذ */
    const whenLoadingEnds = t2 + loadingProgressDuration;
    navigateTimerRef.current = setTimeout(() => {
      if (hasNavigated.current) return;
      hasNavigated.current = true;
      setPhase("exit");
      setTimeout(() => {
        window.location.replace("/login");
      }, exitTransitionDuration);
    }, whenLoadingEnds);

    return () => {
      clearTimeout(toTagline);
      clearTimeout(toLoading);
      if (navigateTimerRef.current) {
        clearTimeout(navigateTimerRef.current);
        navigateTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (phase !== "loading") return;

    const duration = SPLASH_CONFIG.loadingProgressDuration;
    const start = Date.now();
    const frame = () => {
      const elapsed = Date.now() - start;
      const p = Math.min(100, (elapsed / duration) * 100);
      setLoadingProgress(p >= 99.5 ? 100 : p);
      if (p < 100) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, [phase]);

  /** العبارة تظهر ثم تبقى ثابتة حتى نهاية الشاشة */
  const taglineVisible = phase === "tagline" || phase === "loading" || phase === "exit";
  const showLoading = phase === "loading" || phase === "exit";
  const isExiting = phase === "exit";

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6">
      {/* تدرج الخلفية: أبيض مائل للسماوي أعلى → سماوي فاتح → سماوي أوضح أسفل */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, #F0F8FC 0%, #E3F4F9 30%, #D6EFF6 60%, #C5E8F0 100%)",
        }}
        aria-hidden
      />
      {/* إضاءة ناعمة في أعلى الشاشة (مع لمسة سماوية خفيفة) */}
      <div
        className="absolute inset-x-0 top-0 h-[50%]"
        style={{
          background:
            "radial-gradient(ellipse 100% 65% at 50% -10%, rgba(255,255,255,0.7) 0%, rgba(200,230,245,0.25) 35%, transparent 65%)",
        }}
        aria-hidden
      />
      {/* زخرفة هندسية خفيفة في الأسفل — تضيف لونًا دون إزعاج */}
      <div
        className="absolute inset-x-0 bottom-0 h-[50%] w-full opacity-[0.12]"
        style={{
          maskImage: "linear-gradient(to top, black 0%, transparent 60%)",
          WebkitMaskImage: "linear-gradient(to top, black 0%, transparent 60%)",
          filter: "blur(4px)",
        }}
        aria-hidden
      >
        <svg
          viewBox="0 0 400 220"
          className="h-full w-full object-cover object-bottom"
          preserveAspectRatio="xMidYMax slice"
        >
          <defs>
            <pattern
              id="splash-ornament"
              x="0"
              y="0"
              width="200"
              height="140"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 90 Q60 50 120 90 T240 90 M10 110 Q70 70 130 110 T250 110 M30 130 Q90 90 150 130 T270 130"
                fill="none"
                stroke="#BFE7EC"
                strokeWidth="1"
                opacity="0.6"
              />
              <circle cx="120" cy="110" r="40" fill="none" stroke="#BFE7EC" strokeWidth="0.7" opacity="0.45" />
              <circle cx="40" cy="75" r="26" fill="none" stroke="#BFE7EC" strokeWidth="0.6" opacity="0.4" />
              <circle cx="200" cy="75" r="26" fill="none" stroke="#BFE7EC" strokeWidth="0.6" opacity="0.4" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#splash-ornament)" />
        </svg>
      </div>

      <motion.div
        className="relative z-10 flex flex-col items-center gap-8"
        initial={false}
        animate={{
          opacity: isExiting ? 0 : 1,
        }}
        transition={{ duration: SPLASH_CONFIG.exitTransitionDuration / 1000 }}
      >
        <AnimatedLogo
          visible={true}
          duration={SPLASH_CONFIG.logoAppearDuration}
          size={SPLASH_CONFIG.logoSize}
        />
        <div className="min-h-[2.5rem] w-full max-w-sm text-center">
          <TaglineSection
            visible={taglineVisible}
            appearDuration={SPLASH_CONFIG.taglineAppearDuration}
            disappearDuration={SPLASH_CONFIG.taglineDisappearDuration}
          />
        </div>
        <div className="min-h-[4rem] w-full flex flex-col items-center justify-center">
          <LoadingSection
            visible={showLoading}
            progress={loadingProgress}
            appearDuration={SPLASH_CONFIG.loadingBarAppearDuration}
          />
        </div>
      </motion.div>
    </div>
  );
}
