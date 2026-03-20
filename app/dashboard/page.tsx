import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardDrawer } from "@/components/dashboard/DashboardDrawer";
import { DashboardWelcomeSection } from "@/components/dashboard/DashboardWelcomeSection";
import { TotalTasksCount } from "@/components/dashboard/TotalTasksCount";
import { SharedTasksNotification } from "@/components/dashboard/SharedTasksNotification";
import { DashboardSmartContextSection } from "@/components/dashboard/DashboardSmartContextSection";
import { DashboardStatsSection } from "@/components/dashboard/DashboardStatsSection";
import { DashboardUpcomingTasksSection } from "@/components/dashboard/DashboardUpcomingTasksSection";
import { DashboardTodayScheduleSection } from "@/components/dashboard/DashboardTodayScheduleSection";
import { DashboardRecentActivitySection } from "@/components/dashboard/DashboardRecentActivitySection";
import { DashboardDailyInsightSection } from "@/components/dashboard/DashboardDailyInsightSection";
import { BottomNavigation } from "@/components/dashboard/BottomNavigation";
import { TasksRefreshPolling } from "@/components/dashboard/TasksRefreshPolling";

export default function DashboardPage() {
  const drawerOpen = false;

  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <TasksRefreshPolling />
      <DashboardDrawer open={drawerOpen} />

      <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-5 pb-32">
        <div className="flex-1">
          <DashboardHeader />
          {/* مرسل لقياس التمرير — الهيدر يتقلص عندما يخرج هذا العنصر من أعلى الشاشة */}
          <div id="header-scroll-sentinel" className="h-0 w-full" aria-hidden />
          <div className="mt-3 space-y-5">
            <DashboardWelcomeSection />
            <SharedTasksNotification />
            <TotalTasksCount />
            <DashboardSmartContextSection />
            <DashboardStatsSection />
            <DashboardUpcomingTasksSection />
            <DashboardTodayScheduleSection />
            <DashboardRecentActivitySection />
            <DashboardDailyInsightSection />
          </div>
        </div>

        <BottomNavigation />
      </div>
    </div>
  );
}

