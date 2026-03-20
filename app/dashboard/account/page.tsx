import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardDrawer } from "@/components/dashboard/DashboardDrawer";
import { BottomNavigation } from "@/components/dashboard/BottomNavigation";
import { AccountPageContent } from "@/components/dashboard/AccountPageContent";
import { User } from "lucide-react";

export default function AccountPage() {
  return (
    <div className="min-h-screen bg-[#F7F9FC]">
      <DashboardDrawer open={false} />

      <div className="mx-auto flex min-h-screen max-w-md flex-col px-4 py-5 pb-32">
        <div className="flex-1">
          <DashboardHeader />
          <div id="header-scroll-sentinel" className="h-0 w-full" aria-hidden />
          <div className="mt-6" dir="rtl">
            <h1 className="text-xl font-bold text-[#15314B] flex items-center gap-2">
              <User className="h-6 w-6 text-[#0E4A8A]" strokeWidth={2} />
              الحساب
            </h1>
            <p className="mt-3 text-[14px] text-[#64748B]">
              معلومات حسابك وتفضيلاتك في رفيق.
            </p>
          </div>
          <AccountPageContent />
        </div>

        <BottomNavigation />
      </div>
    </div>
  );
}
