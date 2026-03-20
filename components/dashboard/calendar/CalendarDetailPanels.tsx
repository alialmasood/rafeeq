"use client";

import { useMemo, useState, type ReactNode } from "react";
import type { CalendarEvent } from "@/lib/calendar-utils";
import {
  eventsForDay,
  getFreeSlots,
  getConflicts,
  getBackToBack,
  bestSlotForDuration,
  formatTimeShort,
} from "@/lib/calendar-utils";
import { Clock3, AlertTriangle, Zap, ListTodo } from "lucide-react";

type SmartPanelTab = "tasks" | "slots" | "suggestions" | "conflicts";

const TAB_LABELS: Record<SmartPanelTab, string> = {
  tasks: "مهام اليوم",
  slots: "الفترات المتاحة",
  suggestions: "الاقتراحات",
  conflicts: "التعارضات",
};

const TAB_ICON: Record<SmartPanelTab, typeof ListTodo> = {
  tasks: ListTodo,
  slots: Clock3,
  suggestions: Zap,
  conflicts: AlertTriangle,
};

function PanelShell({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof ListTodo;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-[#EEF2F7] bg-white shadow-[0_4px_14px_rgba(15,23,42,0.03)]">
      <div className="flex items-center gap-2 border-b border-[#F1F5F9] px-4 py-3">
        <Icon className="h-4 w-4 text-[#0E4A8A]" strokeWidth={1.8} />
        <h3 className="text-[14px] font-semibold text-[#0F172A]">{title}</h3>
      </div>
      <div className="p-3">{children}</div>
    </div>
  );
}

interface CalendarDetailPanelsProps {
  events: CalendarEvent[];
  selectedDate: Date | null;
  focusDate: Date;
  onEventClick: (e: CalendarEvent) => void;
}

export function CalendarDetailPanels({
  events,
  selectedDate,
  focusDate,
  onEventClick,
}: CalendarDetailPanelsProps) {
  const [activeTab, setActiveTab] = useState<SmartPanelTab>("tasks");

  const date = selectedDate || focusDate;
  const dayEvents = useMemo(
    () => eventsForDay(events, date).sort((a, b) => a.start.getTime() - b.start.getTime()),
    [events, date]
  );
  const freeSlots = useMemo(() => getFreeSlots(events, date), [events, date]);
  const conflicts = useMemo(() => getConflicts(dayEvents), [dayEvents]);
  const backToBack = useMemo(() => getBackToBack(dayEvents), [dayEvents]);
  const bestSlot = useMemo(() => bestSlotForDuration(freeSlots, 30), [freeSlots]);

  const activeTitle = TAB_LABELS[activeTab];
  const ActiveIcon = TAB_ICON[activeTab];

  return (
    <section className="space-y-3.5" dir="rtl">
      <div className="rounded-2xl border border-[#EEF2F7] bg-[#F8FAFC] p-1.5">
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {(Object.keys(TAB_LABELS) as SmartPanelTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-xl px-3 py-2 text-[12px] font-medium transition-colors ${
                activeTab === tab
                  ? "bg-white text-[#0E4A8A] border border-[#DBEAFE] shadow-[0_2px_8px_rgba(14,74,138,0.08)]"
                  : "text-[#64748B] hover:bg-white/70"
              }`}
            >
              {TAB_LABELS[tab]}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "tasks" && (
        <PanelShell title={activeTitle} icon={ActiveIcon}>
          {dayEvents.length === 0 ? (
            <p className="text-[13px] text-[#94A3B8]">لا مهام في هذا اليوم</p>
          ) : (
            <ul className="space-y-2">
              {dayEvents.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => onEventClick(e)}
                    className="w-full text-right rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 transition-colors hover:bg-[#F1F5F9]"
                  >
                    <p className="text-[13px] font-semibold text-[#0F172A] truncate">{e.title}</p>
                    <p className="mt-1 text-[11px] text-[#64748B]">{formatTimeShort(e.start)}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </PanelShell>
      )}

      {activeTab === "slots" && (
        <PanelShell title={activeTitle} icon={ActiveIcon}>
          {freeSlots.length === 0 ? (
            <p className="text-[13px] text-[#94A3B8]">لا توجد فترات فارغة طويلة</p>
          ) : (
            <ul className="space-y-2">
              {freeSlots.map((s, i) => (
                <li
                  key={i}
                  className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2.5 text-[13px] text-[#065F46]"
                >
                  {formatTimeShort(s.start)} - {formatTimeShort(s.end)} · {s.minutes} د
                </li>
              ))}
            </ul>
          )}
        </PanelShell>
      )}

      {activeTab === "suggestions" && (
        <PanelShell title={activeTitle} icon={ActiveIcon}>
          <ul className="space-y-2">
            <li className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-[13px] text-[#334155]">
              {bestSlot ? (
                <>
                  أفضل وقت لمهمة قصيرة: <strong>{formatTimeShort(bestSlot.start)}</strong>
                </>
              ) : (
                "اليوم مزدحم نسبيًا، لا توجد فجوة طويلة مناسبة."
              )}
            </li>
            {conflicts.length > 0 && (
              <li className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5 text-[13px] text-[#92400E]">
                يُنصح بإعادة جدولة {conflicts.length} عنصر لتقليل التعارضات.
              </li>
            )}
          </ul>
        </PanelShell>
      )}

      {activeTab === "conflicts" && (
        <PanelShell title={activeTitle} icon={ActiveIcon}>
          {conflicts.length === 0 && backToBack.length === 0 ? (
            <p className="text-[13px] text-[#059669]">لا توجد تعارضات لهذا اليوم.</p>
          ) : (
            <ul className="space-y-2">
              {conflicts.map((c, i) => (
                <li
                  key={i}
                  className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-[13px] text-[#B91C1C]"
                >
                  تعارض: "{c.a.title}" مع "{c.b.title}"
                </li>
              ))}
              {backToBack.map((b, i) => (
                <li
                  key={`btb-${i}`}
                  className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5 text-[13px] text-[#92400E]"
                >
                  "{b.a.title}" ثم "{b.b.title}" (فجوة {b.gapMinutes} د)
                </li>
              ))}
            </ul>
          )}
        </PanelShell>
      )}
    </section>
  );
}
