interface DashboardDrawerProps {
  open: boolean;
}

const navItems = [
  { key: "home", label: "الرئيسية", active: true },
  { key: "tasks", label: "المهام", active: false },
  { key: "meetings", label: "الاجتماعات", active: false },
  { key: "notes", label: "الملاحظات", active: false },
  { key: "settings", label: "الإعدادات", active: false },
  { key: "support", label: "الدعم", active: false },
];

export function DashboardDrawer({ open }: DashboardDrawerProps) {
  if (!open) return null;

  return (
    <aside
      className="fixed inset-y-0 right-0 z-40 w-64 bg-white shadow-lg border-l border-[#E7ECF3]"
      aria-label="القائمة الجانبية لرفيق"
    >
      <div className="flex h-full flex-col px-4 py-5">
        {/* المستخدم */}
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#DDF7FB] text-sm font-bold text-[#0E4A8A]">
            ع
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-[#15314B]">علي أحمد</p>
            <p className="text-[11px] text-[#7C93A8]">حسابك في رفيق</p>
          </div>
        </div>

        {/* القوائم */}
        <nav className="flex-1 space-y-1" aria-label="روابط الداشبورد">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-right ${
                item.active
                  ? "bg-blue-50 text-blue-700"
                  : "text-[#15314B] hover:bg-gray-50"
              }`}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* زر تسجيل الخروج */}
        <button
          type="button"
          className="mt-4 flex w-full items-center justify-between rounded-xl border border-[#FCE2E2] bg-[#FFF5F5] px-3 py-2 text-sm font-semibold text-[#EF4444]"
        >
          <span>تسجيل الخروج</span>
        </button>
      </div>
    </aside>
  );
}


