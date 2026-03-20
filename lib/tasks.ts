/**
 * تحويل تاريخ ووقت المهمة إلى مجموعة زمنية ونص عرض للواجهة
 */

export type TimeGroupId = "overdue" | "today" | "tomorrow" | "this_week" | "later";

/** دورة حياة المهمة — لا حذف فعلي */
export type TaskStatus = "active" | "completed" | "postponed" | "archived";

const ARABIC_DAY_NAMES: Record<number, string> = {
  0: "الأحد",
  1: "الاثنين",
  2: "الثلاثاء",
  3: "الأربعاء",
  4: "الخميس",
  5: "الجمعة",
  6: "السبت",
};

function parseDate(dateStr: string | null): Date | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const d = new Date(dateStr + "T12:00:00");
  return isNaN(d.getTime()) ? null : d;
}

/** تحويل وقت 24h مثل "09:00" إلى "9:00 ص" أو "2:30 م" */
function formatTimeAr(timeStr: string | null): string {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr)) return "";
  const [h, m] = timeStr.split(":").map(Number);
  if (h === 0) return `12:${String(m).padStart(2, "0")} ص`;
  if (h === 12) return `12:${String(m).padStart(2, "0")} م`;
  if (h < 12) return `${h}:${String(m).padStart(2, "0")} ص`;
  return `${h - 12}:${String(m).padStart(2, "0")} م`;
}

/**
 * يُرجع مجموعة زمنية من تاريخ المهمة (YYYY-MM-DD).
 * للمؤجلة يمكن تمرير postponedUntil لاستخدامه بدل dueDate.
 */
export function getTimeGroup(dueDateStr: string | null, postponedUntilStr?: string | null): TimeGroupId {
  const dateToUse = (postponedUntilStr && postponedUntilStr.trim() !== "") ? postponedUntilStr : dueDateStr;
  const due = parseDate(dateToUse);
  if (!due) return "later";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDay = new Date(due);
  dueDay.setHours(0, 0, 0, 0);
  const diffDays = Math.round((dueDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) return "overdue";
  if (diffDays === 0) return "today";
  if (diffDays === 1) return "tomorrow";
  const weekLater = new Date(today);
  weekLater.setDate(weekLater.getDate() + 7);
  if (dueDay <= weekLater) return "this_week";
  return "later";
}

/**
 * نص عرض التاريخ والوقت للمهمة (مثل "اليوم • 9:00 ص")
 */
export function getTaskDateDisplay(dueDateStr: string | null, dueTimeStr: string | null): string {
  const due = parseDate(dueDateStr);
  const timePart = formatTimeAr(dueTimeStr);
  const sep = timePart ? " • " : "";
  if (!due) return timePart || "—";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDay = new Date(due);
  dueDay.setHours(0, 0, 0, 0);
  const diffDays = Math.round((dueDay.getTime() - today.getTime()) / (24 * 60 * 60 * 1000));
  let dayLabel: string;
  if (diffDays < -1) dayLabel = "منتهية";
  else if (diffDays === -1) dayLabel = "أمس";
  else if (diffDays === 0) dayLabel = "اليوم";
  else if (diffDays === 1) dayLabel = "غداً";
  else if (diffDays < 7) dayLabel = ARABIC_DAY_NAMES[due.getDay()] ?? due.toLocaleDateString("ar-SA");
  else dayLabel = due.toLocaleDateString("ar-SA", { day: "numeric", month: "short", year: "numeric" });
  return `${dayLabel}${sep}${timePart}`.trim();
}
