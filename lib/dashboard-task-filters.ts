/**
 * فلترة مهام لوحة التحكم: المكتملة والمؤرشفة تُعرض في تبويب المكتمل/المؤرشف فقط،
 * ولا تُحسب في بطاقات «مهام اليوم» وغيرها.
 */
export function isTaskOpenForDashboardStats(status: string | undefined | null): boolean {
  const s = String(status ?? "active").toLowerCase();
  return s !== "completed" && s !== "archived";
}
