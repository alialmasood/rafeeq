"use client";

import { motion } from "framer-motion";
import { SPLASH_TAGLINE, RAFEEQ_COLORS } from "@/lib/splash-config";

interface TaglineSectionProps {
  /** هل العبارة معروضة */
  visible: boolean;
  /** مدة ظهور النص (Fade In / Typewriter) */
  appearDuration?: number;
  /** مدة الاختفاء */
  disappearDuration?: number;
  /** النص المعروض - يمكن تغييره من التكوين */
  text?: string;
  className?: string;
}

export function TaglineSection({
  visible,
  appearDuration = 1200,
  disappearDuration = 750,
  text = SPLASH_TAGLINE,
  className = "",
}: TaglineSectionProps) {
  return (
    <motion.p
      className={`text-center text-2xl font-bold tracking-tight sm:text-3xl ${className}`}
      style={{
        color: RAFEEQ_COLORS.taglineText,
        fontFamily: "var(--font-cairo), var(--font-tajawal), system-ui, sans-serif",
      }}
      initial={{ opacity: 0, y: 8 }}
      animate={{
        opacity: visible ? 1 : 0,
        y: visible ? 0 : 8,
      }}
      transition={{
        duration: visible ? appearDuration / 1000 : disappearDuration / 1000,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
    >
      {text}
    </motion.p>
  );
}
