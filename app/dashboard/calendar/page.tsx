import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { BottomNavigation } from "@/components/dashboard/BottomNavigation";
import { TasksRefreshPolling } from "@/components/dashboard/TasksRefreshPolling";
import { CalendarPageContent } from "@/components/dashboard/CalendarPageContent";

export default function CalendarPage() {
  return (
    <div className="min-h-screen bg-[#F7F9FC] w-full max-w-full min-w-0 overflow-x-hidden" dir="rtl">
      <TasksRefreshPolling />
      <div className="mx-auto flex min-h-screen w-full max-w-full flex-col px-4 pt-4 pb-28 sm:pb-32 lg:max-w-4xl lg:px-6 lg:pt-4 min-w-0 box-border overflow-x-hidden">
        <div className="flex-1 min-w-0 flex flex-col gap-4 w-full max-w-full overflow-x-hidden min-w-0">
          <DashboardHeader />
          <div id="header-scroll-sentinel" className="h-0 w-full shrink-0" aria-hidden />
          <CalendarPageContent />
        </div>
        <BottomNavigation active="calendar" />
      </div>
    </div>
  );
}
