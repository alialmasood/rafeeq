import { DashboardFloatingActionWithModal } from "@/components/dashboard/DashboardFloatingActionWithModal";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <DashboardFloatingActionWithModal />
    </>
  );
}
