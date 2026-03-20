"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { LOGO_PATH } from "@/lib/splash-config";

interface AnimatedLogoProps {
  /** هل الشعار ظاهر (للمراحل اللاحقة عندما يبقى الشعار فقط) */
  visible?: boolean;
  /** مدة ظهور الأنيميشن بالمللي ثانية */
  duration?: number;
  /** حجم الشعار بالبكسل */
  size?: number;
  className?: string;
}

export function AnimatedLogo({
  visible = true,
  duration = 900,
  size = 160,
  className = "",
}: AnimatedLogoProps) {
  if (!visible) return null;

  return (
    <motion.div
      className={`flex shrink-0 items-center justify-center ${className}`}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        duration: duration / 1000,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
    >
      <Image
        src={LOGO_PATH}
        alt="رفيق"
        width={size}
        height={size}
        priority
        className="object-contain"
      />
    </motion.div>
  );
}
