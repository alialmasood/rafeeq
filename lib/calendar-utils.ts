/**
 * أدوات التقويم: فترات زمنية، تعارضات، أوقات فراغ، ضغط اليوم.
 */

export type CalendarEventType = "task" | "meeting" | "appointment" | "followup" | "shared";

export interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  type: CalendarEventType;
  priority: "high" | "medium" | "low";
  isShared?: boolean;
  status: string;
  category?: string;
  description?: string;
  entityId?: string;
}

export interface TimeSlot {
  start: Date;
  end: Date;
  minutes: number;
}

const DAY_START_HOUR = 6;
const DAY_END_HOUR = 23;
const SLOT_MINUTES = 15;

/** تحويل dueDate + dueTime إلى Date مع مدة افتراضية (دقيقة) */
export function toCalendarEvent(
  id: string,
  title: string,
  dueDate: string,
  dueTime: string | null | undefined,
  opts: {
    type?: CalendarEventType;
    priority?: "high" | "medium" | "low";
    isShared?: boolean;
    status?: string;
    category?: string;
    description?: string;
    durationMinutes?: number;
  } = {}
): CalendarEvent {
  const [y, m, d] = dueDate.slice(0, 10).split("-").map(Number);
  const timeStr = dueTime || "09:00";
  const [h = 9, min = 0] = timeStr.slice(0, 5).split(":").map(Number);
  const start = new Date(y, m - 1, d, h, min, 0);
  const duration = opts.durationMinutes ?? (opts.type === "meeting" ? 60 : 30);
  const end = new Date(start.getTime() + duration * 60 * 1000);
  return {
    id,
    title,
    start,
    end,
    type: opts.type ?? "task",
    priority: opts.priority ?? "medium",
    isShared: opts.isShared,
    status: opts.status ?? "active",
    category: opts.category,
    description: opts.description,
    entityId: id,
  };
}

/** أحداث يوم معين من قائمة أحداث */
export function eventsForDay(events: CalendarEvent[], day: Date): CalendarEvent[] {
  const key = dayToKey(day);
  return events.filter((e) => dayToKey(e.start) === key);
}

export function dayToKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** هل حدثان متداخلان؟ */
export function isOverlap(a: CalendarEvent, b: CalendarEvent): boolean {
  return a.start < b.end && b.start < a.end;
}

/** تعارضات ضمن قائمة أحداث يوم */
export function getConflicts(events: CalendarEvent[]): { a: CalendarEvent; b: CalendarEvent }[] {
  const sorted = [...events].sort((x, y) => x.start.getTime() - y.start.getTime());
  const conflicts: { a: CalendarEvent; b: CalendarEvent }[] = [];
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      if (sorted[i].end <= sorted[j].start) break;
      if (isOverlap(sorted[i], sorted[j])) conflicts.push({ a: sorted[i], b: sorted[j] });
    }
  }
  return conflicts;
}

/** مهام متتالية بدون استراحة (أقل من دقائق معينة) */
export function getBackToBack(
  events: CalendarEvent[],
  minBreakMinutes: number = 15
): { a: CalendarEvent; b: CalendarEvent; gapMinutes: number }[] {
  const sorted = [...events].sort((x, y) => x.start.getTime() - y.start.getTime());
  const result: { a: CalendarEvent; b: CalendarEvent; gapMinutes: number }[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    const gapMs = b.start.getTime() - a.end.getTime();
    const gapMinutes = gapMs / (60 * 1000);
    if (gapMinutes >= 0 && gapMinutes < minBreakMinutes)
      result.push({ a, b, gapMinutes: Math.round(gapMinutes) });
  }
  return result;
}

/** الفترات الفارغة في يوم (بين 6 و 23) */
export function getFreeSlots(events: CalendarEvent[], day: Date): TimeSlot[] {
  const dayStart = new Date(day);
  dayStart.setHours(DAY_START_HOUR, 0, 0, 0);
  const dayEnd = new Date(day);
  dayEnd.setHours(DAY_END_HOUR, 0, 0, 0);
  const dayEvents = eventsForDay(events, day).sort((a, b) => a.start.getTime() - b.start.getTime());
  const slots: TimeSlot[] = [];
  let cursor = dayStart.getTime();
  for (const e of dayEvents) {
    const es = e.start.getTime();
    const ee = e.end.getTime();
    if (es > cursor) {
      const minutes = (es - cursor) / (60 * 1000);
      if (minutes >= SLOT_MINUTES)
        slots.push({
          start: new Date(cursor),
          end: new Date(es),
          minutes: Math.floor(minutes),
        });
    }
    if (ee > cursor) cursor = ee;
  }
  if (cursor < dayEnd.getTime()) {
    const minutes = (dayEnd.getTime() - cursor) / (60 * 1000);
    if (minutes >= SLOT_MINUTES)
      slots.push({
        start: new Date(cursor),
        end: dayEnd,
        minutes: Math.floor(minutes),
      });
  }
  return slots;
}

/** إجمالي الدقائق المشغولة في يوم */
export function getBusyMinutes(events: CalendarEvent[], day: Date): number {
  return eventsForDay(events, day).reduce((sum, e) => {
    return sum + (e.end.getTime() - e.start.getTime()) / (60 * 1000);
  }, 0);
}

/** أفضل فجوة لإضافة مهمة بمدة معينة (دقائق) */
export function bestSlotForDuration(
  freeSlots: TimeSlot[],
  durationMinutes: number
): TimeSlot | null {
  for (const slot of freeSlots) {
    if (slot.minutes >= durationMinutes) return slot;
  }
  return null;
}

/** مستوى ضغط اليوم: خفيف / متوسط / مزدحم */
export type DayLoadLevel = "light" | "medium" | "busy";

export function getDayLoadLevel(
  events: CalendarEvent[],
  day: Date
): DayLoadLevel {
  const busy = getBusyMinutes(events, day);
  const totalMinutes = (DAY_END_HOUR - DAY_START_HOUR) * 60;
  const ratio = busy / totalMinutes;
  if (ratio <= 0.25) return "light";
  if (ratio <= 0.55) return "medium";
  return "busy";
}

/** ساعات اليوم للشبكة (6–23) بتقسيم 15 دقيقة */
export function getDayGridHours(): Date[] {
  const out: Date[] = [];
  const d = new Date();
  d.setHours(DAY_START_HOUR, 0, 0, 0);
  while (d.getHours() < DAY_END_HOUR || (d.getHours() === DAY_END_HOUR && d.getMinutes() === 0)) {
    out.push(new Date(d));
    d.setMinutes(d.getMinutes() + SLOT_MINUTES);
  }
  return out;
}

/** نطاق التركيز: ساعات البداية والنهاية (0–24) */
export function getFocusWindowHours(
  day: Date,
  now: Date,
  deltaHours: number = 3
): { startHour: number; endHour: number } {
  const dayKey = dayToKey(day);
  const nowKey = dayToKey(now);
  const isToday = dayKey === nowKey;
  if (!isToday) {
    return { startHour: 9, endHour: 16 };
  }
  const center = now.getHours() + now.getMinutes() / 60;
  let startHour = center - deltaHours;
  let endHour = center + deltaHours;
  startHour = Math.max(DAY_START_HOUR, Math.floor(startHour * 2) / 2);
  endHour = Math.min(DAY_END_HOUR, Math.ceil(endHour * 2) / 2);
  if (endHour - startHour < 2) {
    startHour = Math.max(DAY_START_HOUR, endHour - 6);
    endHour = Math.min(DAY_END_HOUR, startHour + 6);
  }
  return { startHour, endHour };
}

/** ساعات الشبكة بين بداية ونهاية (بالساعات الكسرية)، بتقسيم 15 دقيقة */
export function getGridHoursBetween(startHour: number, endHour: number): Date[] {
  const out: Date[] = [];
  const startM = startHour * 60;
  const endM = endHour * 60;
  for (let m = startM; m < endM; m += SLOT_MINUTES) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setMinutes(m);
    out.push(new Date(d.getTime()));
  }
  return out;
}

export function formatTime(d: Date): string {
  return d.toLocaleTimeString("ar-SA", { hour: "2-digit", minute: "2-digit", hour12: true });
}

export function formatTimeShort(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  if (h < 12) return `${h}:${String(m).padStart(2, "0")} ص`;
  if (h === 12) return `12:${String(m).padStart(2, "0")} م`;
  return `${h - 12}:${String(m).padStart(2, "0")} م`;
}

/** نوع من category أو shared */
export function eventTypeFromTask(
  category?: string | null,
  isShared?: boolean
): CalendarEventType {
  if (isShared) return "shared";
  const c = (category || "").toLowerCase();
  if (c.includes("اجتماع")) return "meeting";
  if (c.includes("موعد")) return "appointment";
  if (c.includes("متابعة")) return "followup";
  return "task";
}

/** نتيجة اقتراح وقت: الفترة + سبب مختصر */
export interface SuggestedSlot {
  slot: TimeSlot;
  score: number;
  reason: "energy" | "free" | "priority" | "focus";
  label: string;
}

/**
 * نقاط الطاقة حسب وقت اليوم (للإنتاجية والتركيز):
 * صباحي مبكر 6–8، ذروة تركيز 8–11، بعد الظهر 11–14، فترة ثانية 14–17، مساء 17–23
 */
function energyScoreForHour(hour: number): number {
  if (hour >= 8 && hour < 11) return 1.35;   // ذروة تركيز
  if (hour >= 14 && hour < 17) return 1.2;    // فترة إنتاجية ثانية
  if (hour >= 11 && hour < 14) return 1.05;   // قبل/بعد الغداء
  if (hour >= 6 && hour < 8) return 0.95;    // صباح مبكر
  if (hour >= 17 && hour < 20) return 0.9;    // مساء
  return 0.85;                                 // 20–23
}

/** هل الفترة تلي مهمة عالية الأولوية مباشرة (وقت تدفق)؟ */
function isAfterHighPriority(slot: TimeSlot, dayEvents: CalendarEvent[]): boolean {
  for (const e of dayEvents) {
    if (e.priority !== "high") continue;
    const gap = (slot.start.getTime() - e.end.getTime()) / (60 * 1000);
    if (gap >= 0 && gap <= 30) return true;
  }
  return false;
}

/** أفضل 3 أوقات مقترحة لليوم حسب الفراغ، الأولوية، والطاقة */
export function getBestTimeSlots(
  events: CalendarEvent[],
  day: Date,
  minDurationMinutes: number = 30,
  count: number = 3
): SuggestedSlot[] {
  const freeSlots = getFreeSlots(events, day).filter((s) => s.minutes >= minDurationMinutes);
  const dayEvents = eventsForDay(events, day);

  const scored: SuggestedSlot[] = freeSlots.map((slot) => {
    const startHour = slot.start.getHours() + slot.start.getMinutes() / 60;
    const energy = energyScoreForHour(startHour);
    const freeScore = Math.min(slot.minutes / 60, 2); // حتى ساعتين فراغ = ممتاز
    const afterHigh = isAfterHighPriority(slot, dayEvents);
    const priorityBonus = afterHigh ? 1.25 : 1;
    const score = energy * (0.4 + freeScore * 0.3) * priorityBonus;

    let reason: SuggestedSlot["reason"] = "free";
    let label = `فراغ ${slot.minutes} دقيقة`;
    if (afterHigh) {
      reason = "priority";
      label = "بعد مهمة مهمة — وقت تركيز";
    } else if (energy >= 1.3) {
      reason = "energy";
      label = "ذروة تركيز صباحية";
    } else if (energy >= 1.15) {
      reason = "energy";
      label = "فترة إنتاجية بعد الظهر";
    } else if (slot.minutes >= 60) {
      reason = "free";
      label = `فراغ ساعة كاملة · ${slot.minutes} د`;
    } else {
      reason = "focus";
      label = `فراغ جيد · ${slot.minutes} د`;
    }

    return { slot, score, reason, label };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map((s) => s);
}
