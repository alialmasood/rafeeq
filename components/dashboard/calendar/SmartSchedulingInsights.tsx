"use client";

import type { ComponentType } from "react";
import { AlertTriangle, CalendarClock, Lightbulb, Sparkles } from "lucide-react";

interface InsightRow {
  id: string;
  icon: ComponentType<{ className?: string; strokeWidth?: number }>;
  text: string;
  tone: "neutral" | "positive" | "warn";
}

interface SmartSchedulingInsightsProps {
  freeSlotText: string | null;
  bestTimeToAdd: string | null;
  backToBackText: string | null;
  busiestDayText: string | null;
  conflictText: string | null;
}

export function SmartSchedulingInsights({
  freeSlotText,
  bestTimeToAdd,
  backToBackText,
  busiestDayText,
  conflictText,
}: SmartSchedulingInsightsProps) {
  const items: InsightRow[] = [];
  if (freeSlotText) items.push({ id: "free", icon: Sparkles, text: freeSlotText, tone: "positive" });
  if (bestTimeToAdd) items.push({ id: "best", icon: Lightbulb, text: bestTimeToAdd, tone: "positive" });
  if (busiestDayText) items.push({ id: "busy", icon: CalendarClock, text: busiestDayText, tone: "neutral" });
  if (backToBackText) items.push({ id: "btb", icon: AlertTriangle, text: backToBackText, tone: "warn" });
  if (conflictText) items.push({ id: "conf", icon: AlertTriangle, text: conflictText, tone: "warn" });
  if (items.length === 0) return null;

  return (
    <section aria-label="رؤى الجدولة" className="space-y-2.5" dir="rtl">
      <h2 className="text-[12px] font-semibold text-[#94A3B8]">رؤى الجدولة</h2>
      <ul className="space-y-2">
        {items.map((item) => {
          const toneClass =
            item.tone === "warn"
              ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
              : item.tone === "positive"
                ? "border-[#BBF7D0] bg-[#F0FDF4] text-[#065F46]"
                : "border-[#E2E8F0] bg-white text-[#334155]";
          const Icon = item.icon;
          return (
            <li
              key={item.id}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[13px] font-medium shadow-[0_2px_8px_rgba(15,23,42,0.03)] ${toneClass}`}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} />
              <span className="truncate">{item.text}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
