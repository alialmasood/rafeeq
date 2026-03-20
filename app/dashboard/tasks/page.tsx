import { Suspense } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { BottomNavigation } from "@/components/dashboard/BottomNavigation";
import { TasksPageBody } from "@/components/dashboard/TasksPageBody";
import { TasksRefreshPolling } from "@/components/dashboard/TasksRefreshPolling";

export default function TasksPage() {
  return (
    <div className="min-h-screen bg-[#F7F9FC] dashboard-container tasks-page-root w-full max-w-full min-w-0 overflow-x-hidden" dir="rtl">
      <TasksRefreshPolling />
      <div className="mx-auto flex min-h-screen w-full max-w-full flex-col px-4 pt-4 pb-28 sm:pb-32 lg:max-w-5xl lg:px-6 lg:pt-4 min-w-0 box-border overflow-x-hidden">
        <div className="flex-1 min-w-0 flex flex-col gap-4 w-full max-w-full overflow-x-hidden min-w-0">
          <DashboardHeader />
          <div id="header-scroll-sentinel" className="h-0 w-full shrink-0" aria-hidden />
          <Suspense fallback={<div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#0E4A8A]" /></div>}>
            <TasksPageBody />
          </Suspense>
        </div>
        <BottomNavigation active="tasks" />
      </div>
    </div>
  );
}
