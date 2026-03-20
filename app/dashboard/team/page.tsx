import { Suspense } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardDrawer } from "@/components/dashboard/DashboardDrawer";
import { BottomNavigation } from "@/components/dashboard/BottomNavigation";
import { TeamPageContent } from "@/components/dashboard/TeamPageContent";
import { Users } from "lucide-react";

export default function TeamPage() {
  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <DashboardDrawer open={false} />

      <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-5 pb-32">
        <div className="flex-1">
          <DashboardHeader />
          <div id="header-scroll-sentinel" className="h-0 w-full" aria-hidden />
          <div className="mt-6" dir="rtl">
            <h1 className="text-xl font-bold text-[#15314B] flex items-center gap-2">
              <Users className="h-6 w-6 text-[#0E4A8A]" strokeWidth={2} />
              فريق العمل
            </h1>
            <p className="mt-3 text-[14px] text-[#64748B]">
              ابحث عن أشخاص مسجلين في النظام وأضفهم لفريقك، ثم شارك المهام أو اسندها من بطاقة المهمة.
            </p>
          </div>
          <Suspense fallback={<div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E2E8F0] border-t-[#0E4A8A]" /></div>}>
            <TeamPageContent />
          </Suspense>
        </div>

        <BottomNavigation />
      </div>
    </div>
  );
}
