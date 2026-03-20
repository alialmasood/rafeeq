export function QuickActions() {
  const actions = [
    {
      label: "مهمة جديدة",
      icon: "✓",
      iconBg: "bg-blue-100",
      iconText: "text-blue-600",
    },
    {
      label: "ملاحظة جديدة",
      icon: "✎",
      iconBg: "bg-cyan-100",
      iconText: "text-cyan-600",
    },
    {
      label: "اجتماع",
      icon: "🕒",
      iconBg: "bg-orange-100",
      iconText: "text-orange-600",
    },
    {
      label: "سجل اليوم",
      icon: "📅",
      iconBg: "bg-indigo-100",
      iconText: "text-indigo-600",
    },
  ];

  return (
    <section aria-label="إجراءات سريعة">
      <div className="grid grid-cols-2 gap-3">
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#E7ECF3] bg-white p-4 text-right shadow-sm transition-all duration-200 hover:shadow-md hover:scale-[1.02] active:scale-[0.98] animate-fadeIn"
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm ${action.iconBg} ${action.iconText}`}
            >
              <span aria-hidden>{action.icon}</span>
            </div>
            <span className="text-sm font-medium text-[#15314B]">
              {action.label}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}


