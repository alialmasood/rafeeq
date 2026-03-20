/**
 * محرك Overlap Layout لـ Day View
 * يعرض المهام المتداخلة زمنيًا بشكل احترافي (مثل Google Calendar)
 */

import type { CalendarEvent } from "@/lib/calendar-utils";

/** فاصل صغير بين الأعمدة (نسبة مئوية) */
const LANE_GAP_PCT = 1.5;

// ─── 1) اكتشاف التداخل ───────────────────────────────────────────────────

/**
 * هل الحدث A يتداخل مع الحدث B؟
 * startA < endB && startB < endA
 */
export function eventsOverlap(a: CalendarEvent, b: CalendarEvent): boolean {
  const startA = a.start.getTime();
  const endA = a.end.getTime();
  const startB = b.start.getTime();
  const endB = b.end.getTime();
  return startA < endB && startB < endA;
}

// ─── 2) ترتيب المهام ─────────────────────────────────────────────────────

/**
 * ترتيب الأحداث: start تصاعدي، ثم end تصاعدي
 */
export function sortEvents(events: CalendarEvent[]): CalendarEvent[] {
  return [...events].sort((a, b) => {
    const startDiff = a.start.getTime() - b.start.getTime();
    if (startDiff !== 0) return startDiff;
    return a.end.getTime() - b.end.getTime();
  });
}

// ─── 3) تقسيم إلى Overlap Clusters ───────────────────────────────────────

/**
 * تقسيم المهام إلى clusters — كل cluster يحتوي مهام متداخلة (مباشر أو غير مباشر)
 * مثال: A يتداخل مع B، B يتداخل مع C → A و B و C في نفس الـ cluster
 * يستخدم Union-Find لاكتشاف المكونات المتصلة في رسم التداخل
 */
export function buildOverlapClusters(events: CalendarEvent[]): CalendarEvent[][] {
  if (events.length === 0) return [];
  if (events.length === 1) return [[...events]];

  const n = events.length;
  const sorted = sortEvents(events);

  // Union-Find
  const parent: number[] = Array.from({ length: n }, (_, i) => i);

  function find(x: number): number {
    if (parent[x] !== x) parent[x] = find(parent[x]);
    return parent[x];
  }

  function union(a: number, b: number) {
    const pa = find(a);
    const pb = find(b);
    if (pa !== pb) parent[pa] = pb;
  }

  // اربط كل حدث متداخل
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (eventsOverlap(sorted[i], sorted[j])) {
        union(i, j);
      }
    }
  }

  // تجميع حسب الـ root
  const map = new Map<number, CalendarEvent[]>();
  for (let i = 0; i < n; i++) {
    const root = find(i);
    if (!map.has(root)) map.set(root, []);
    map.get(root)!.push(sorted[i]);
  }

  // ترتيب كل cluster حسب الوقت
  return Array.from(map.values()).map((cluster) => sortEvents(cluster));
}

// ─── 4) تعيين Lanes داخل كل Cluster ──────────────────────────────────────

export interface LaneAssignment {
  event: CalendarEvent;
  laneIndex: number;
  laneCount: number;
}

/**
 * توزيع المهام على lanes — كل مهمة توضع في أول lane متاح لا يتعارض معها
 */
export function assignLanes(cluster: CalendarEvent[]): LaneAssignment[] {
  if (cluster.length === 0) return [];

  const sorted = sortEvents(cluster);
  const result: LaneAssignment[] = [];
  const active: Array<{ end: number; laneIndex: number }> = [];
  let laneCount = 0;

  for (const ev of sorted) {
    const evStart = ev.start.getTime();
    const evEnd = ev.end.getTime();

    // إزالة الـ lanes التي انتهت قبل بداية هذا الحدث
    for (let i = active.length - 1; i >= 0; i--) {
      if (active[i].end <= evStart) {
        active.splice(i, 1);
      }
    }

    // إيجاد أول lane متاح
    const usedLanes = new Set(active.map((x) => x.laneIndex));
    let laneIndex: number | null = null;

    for (let i = 0; i < laneCount; i++) {
      if (!usedLanes.has(i)) {
        laneIndex = i;
        break;
      }
    }

    if (laneIndex === null) {
      laneIndex = laneCount;
      laneCount += 1;
    }

    active.push({ end: evEnd, laneIndex });
    result.push({ event: ev, laneIndex, laneCount });
  }

  // تحديث laneCount لجميع العناصر في الـ cluster
  const finalLaneCount = laneCount;
  for (const item of result) {
    item.laneCount = finalLaneCount;
  }

  return result;
}

// ─── 5) حساب التخطيط الأفقي (عرض + إزاحة) ───────────────────────────────

export interface HorizontalLayout {
  leftPct: number;
  widthPct: number;
}

/**
 * حساب width و horizontal offset لكل مهمة
 * RTL: lane 0 أقرب لعمود الساعة (يمين)، الـ lanes التالية تمتد يسارًا
 */
export function computeHorizontalLayout(
  laneIndex: number,
  laneCount: number,
  rtl: boolean = true
): HorizontalLayout {
  if (laneCount <= 0) {
    return { leftPct: 0, widthPct: 100 };
  }

  const totalGap = (laneCount - 1) * LANE_GAP_PCT;
  const widthPct = (100 - totalGap) / laneCount;

  let leftPct: number;
  if (rtl) {
    // RTL: lane 0 على اليمين (أقرب لعمود الوقت)
    leftPct = (laneCount - 1 - laneIndex) * (widthPct + LANE_GAP_PCT);
  } else {
    leftPct = laneIndex * (widthPct + LANE_GAP_PCT);
  }

  return { leftPct, widthPct };
}

// ─── الدالة الرئيسية: بناء كل الـ positioned events ─────────────────────

export interface PositionedEvent {
  event: CalendarEvent;
  laneIndex: number;
  laneCount: number;
  leftPct: number;
  widthPct: number;
}

/**
 * بناء قائمة positioned events جاهزة للعرض
 */
export function buildPositionedEvents(
  events: CalendarEvent[],
  rtl: boolean = true
): PositionedEvent[] {
  const clusters = buildOverlapClusters(events);
  const result: PositionedEvent[] = [];

  for (const cluster of clusters) {
    const assignments = assignLanes(cluster);
    for (const { event, laneIndex, laneCount } of assignments) {
      const { leftPct, widthPct } = computeHorizontalLayout(laneIndex, laneCount, rtl);
      result.push({
        event,
        laneIndex,
        laneCount,
        leftPct,
        widthPct,
      });
    }
  }

  return result;
}
