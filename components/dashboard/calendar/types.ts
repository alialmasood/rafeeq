export type CalendarViewMode = "day" | "3days" | "week" | "month";

export type CalendarFilter =
  | "all"
  | "personal"
  | "shared"
  | "meetings"
  | "appointments"
  | "high_priority"
  | "overdue"
  | "completed"
  | "postponed";

export interface TaskForCalendar {
  id: string;
  title: string;
  description?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  status: string;
  priority?: "high" | "medium" | "low";
  category?: string | null;
  sharedWithMe?: boolean;
  sharedBy?: string | null;
  notes?: string | null;
}
