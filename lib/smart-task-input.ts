/**
 * استخراج التاريخ والوقت من نص المهمة بالعربية (Smart Input)
 * مثال: "اجتماع غدًا 10 صباحًا" → { date: "2025-03-19", time: "10:00" }
 */

export interface SmartTaskParseResult {
  /** تاريخ بصيغة YYYY-MM-DD إن وُجد */
  date?: string;
  /** وقت بصيغة HH:mm (24h) إن وُجد */
  time?: string;
  /** النص بعد إزالة عبارات التاريخ/الوقت (اختياري للعرض) */
  cleanTitle?: string;
}

const today = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

const formatDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

/** إرجاع التاريخ بالنسبة لـ "اليوم" (0 = اليوم، 1 = غدًا، 2 = بعد غد، ...) */
function getRelativeDate(offsetDays: number): string {
  const d = today();
  d.setDate(d.getDate() + offsetDays);
  return formatDate(d);
}

/**
 * يحدد إذا كان النص يحتوي على كلمة تاريخ عربي ويُرجع التاريخ المطابق.
 * يدعم: اليوم، غدًا، غدا، بعد غد، الأسبوع القادم (تقريبي).
 */
function parseArabicDate(text: string): { date: string; matched: string } | null {
  const t = text.trim();
  // اليوم (بدون اعتماد على \b لأنه قد لا يعمل جيداً مع العربية)
  if (/اليوم/.test(t)) return { date: getRelativeDate(0), matched: "اليوم" };
  // غدًا / غدا (بكل أشكال الكتابة)
  if (/غد[اًا]/.test(t) || /غدا\s/.test(t)) return { date: getRelativeDate(1), matched: "غدًا" };
  // بعد غد
  if (/بعد\s*غد/.test(t)) return { date: getRelativeDate(2), matched: "بعد غد" };
  // الأسبوع القادم = تقريباً +7
  if (/الأسبوع\s*القادم/.test(t) || /الاسبوع\s*القادم/.test(t))
    return { date: getRelativeDate(7), matched: "الأسبوع القادم" };
  return null;
}

/**
 * يحدد إذا كان النص يحتوي على وقت عربي ويُرجع الوقت بصيغة HH:mm.
 * يدعم: 10 صباحًا، 3 عصرًا، 8 مساءً، 9:30 ص، 14:00، إلخ.
 */
function parseArabicTime(text: string): { time: string; matched: string } | null {
  const t = text.trim();
  // نمط: رقم أو رقم:رقم ثم صباحًا|مساءً|عصرًا|لليل|ص|م
  // 10 صباحًا، 10 ص، ٣ عصرًا، 8 مساءً، 9:30 ص
  const timePatterns = [
    // 10 صباحًا، 10 ص
    /(\d{1,2})\s*(?:صباح[اًا]|ص)\b/,
    // 3 عصرًا، 12 ظهرًا
    /(\d{1,2})\s*(?:عصر[اًا]|ظهر[اًا])\b/,
    // 8 مساءً، 8 م، 8 مساء
    /(\d{1,2})\s*(?:مساء[ًاً]|م)\b/,
    // 9:30 ص، 14:00
    /(\d{1,2}):(\d{2})\s*(?:صباح[اًا]|ص|عصر[اًا]|مساء[ًاً]|م)?\b/,
  ];

  for (const pattern of timePatterns) {
    const m = t.match(pattern);
    if (!m) continue;

    if (m[2] !== undefined) {
      // رقم:رقم مثل 9:30
      let h = parseInt(m[1], 10);
      const min = parseInt(m[2], 10);
      const suffix = (m[3] || "").toLowerCase();
      if (/[ممساء]/.test(suffix) && h >= 1 && h <= 12) h += 12;
      if (h === 12 && /[صصباح]/.test(suffix)) h = 0;
      const HH = String(h).padStart(2, "0");
      const mm = String(min).padStart(2, "0");
      return { time: `${HH}:${mm}`, matched: m[0] };
    }

    let hour = parseInt(m[1], 10);
    const fullMatch = m[0];
    if (/\b(?:عصر|ظهر)/.test(fullMatch)) {
      if (hour >= 1 && hour <= 11) hour += 12; // 3 عصرًا = 15:00
      if (hour === 12) hour = 12; // 12 ظهرًا
    } else if (/\b(?:مساء|م)\b/.test(fullMatch)) {
      if (hour >= 1 && hour <= 11) hour += 12;
      if (hour === 12) hour = 12; // 12 مساءً
    }
    // صباحًا: 1–11 تبقى، 12 = 0 (منتصف الليل) أو 12 ظهرًا نبقيه 12
    if (/\b(?:صباح|ص)\b/.test(fullMatch) && hour === 12) hour = 0;
    const HH = String(hour).padStart(2, "0");
    return { time: `${HH}:00`, matched: fullMatch };
  }
  return null;
}

/**
 * يحلل نص المهمة ويستخرج التاريخ والوقت تلقائياً.
 * مناسب للاستخدام عند تغيير حقل العنوان (onChange أو onBlur).
 */
export function parseSmartTaskInput(text: string): SmartTaskParseResult {
  const result: SmartTaskParseResult = {};
  let cleanTitle = text;

  const dateResult = parseArabicDate(text);
  if (dateResult) {
    result.date = dateResult.date;
    cleanTitle = cleanTitle.replace(dateResult.matched, " ").replace(/\s+/g, " ").trim();
  }

  const timeResult = parseArabicTime(text);
  if (timeResult) {
    result.time = timeResult.time;
    cleanTitle = cleanTitle.replace(timeResult.matched, " ").replace(/\s+/g, " ").trim();
  }

  if (cleanTitle !== text) result.cleanTitle = cleanTitle;
  return result;
}
