"use client";

import { motion } from "framer-motion";
import {
  SPLASH_LOADING_LABEL,
  RAFEEQ_COLORS,
  SPLASH_CONFIG,
} from "@/lib/splash-config";

interface LoadingSectionProps {
  /** هل القسم معروض */
  visible: boolean;
  /** نسبة التحميل 0–100 */
  progress: number;
  /** مدة ظهور القسم */
  appearDuration?: number;
  /** نص التحميل */
  label?: string;
  className?: string;
}

export function LoadingSection({
  visible,
  progress,
  appearDuration = SPLASH_CONFIG.loadingBarAppearDuration,
  label = SPLASH_LOADING_LABEL,
  className = "",
}: LoadingSectionProps) {
  if (!visible) return null;

  return (
    <motion.div
      className={`flex w-full max-w-xs flex-col items-center gap-3 sm:max-w-sm ${className}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: appearDuration / 1000,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
    >
      <div className="flex flex-col gap-1.5 w-full">
        <div className="flex justify-between items-baseline">
          <span
            className="text-sm font-semibold tabular-nums"
            style={{ color: RAFEEQ_COLORS.navy }}
          >
            {Math.round(progress)}%
          </span>
        </div>
        <div className="relative w-full overflow-hidden rounded-full bg-[var(--rafeeq-sky-light)] shadow-inner h-2.5">
          <motion.div
            className="h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${RAFEEQ_COLORS.cyan} 0%, ${RAFEEQ_COLORS.teal} 40%, ${RAFEEQ_COLORS.orange} 75%, ${RAFEEQ_COLORS.orangeLight} 100%)`,
              boxShadow: `0 0 12px ${RAFEEQ_COLORS.orange}40`,
            }}
            initial={{ width: "0%" }}
            animate={{ width: `${progress}%` }}
            transition={{
              duration: 0.35,
              ease: "easeOut",
            }}
          />
        </div>
      </div>
      <motion.span
        className="text-sm font-medium"
        style={{ color: RAFEEQ_COLORS.loadingText }}
      >
        {label}
      </motion.span>
    </motion.div>
  );
}
