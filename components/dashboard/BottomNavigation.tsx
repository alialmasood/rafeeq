"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CheckSquare, Calendar, ClipboardList } from "lucide-react";

type NavKey = "home" | "tasks" | "calendar" | "activity";

interface BottomNavigationProps {
  active?: NavKey;
}

const navItems: { key: NavKey; label: string; Icon: typeof Home; href: string }[] = [
  { key: "home", label: "الرئيسية", Icon: Home, href: "/dashboard" },
  { key: "tasks", label: "المهام", Icon: CheckSquare, href: "/dashboard/tasks" },
  { key: "calendar", label: "التقويم", Icon: Calendar, href: "/dashboard/calendar" },
  { key: "activity", label: "جدول أعمالي", Icon: ClipboardList, href: "/dashboard/agenda" },
];

function getActiveFromPathname(pathname: string): NavKey {
  if (pathname === "/dashboard/tasks") return "tasks";
  if (pathname === "/dashboard/calendar" || pathname.startsWith("/dashboard/calendar/")) return "calendar";
  if (pathname === "/dashboard/agenda") return "activity";
  if (pathname === "/dashboard" || pathname === "/dashboard/") return "home";
  return "home";
}

export function BottomNavigation({ active: activeProp }: BottomNavigationProps) {
  const pathname = usePathname();
  const active = activeProp ?? getActiveFromPathname(pathname ?? "");
  const [animatingKey, setAnimatingKey] = useState<NavKey | null>(null);
  const prevActive = useRef(active);

  useEffect(() => {
    if (prevActive.current !== active) {
      prevActive.current = active;
      setAnimatingKey(active);
      const t = setTimeout(() => setAnimatingKey(null), 180);
      return () => clearTimeout(t);
    }
  }, [active]);

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 mx-auto w-full max-w-md px-3 pb-[calc(env(safe-area-inset-bottom)+12px)] pt-3 overflow-hidden"
      aria-label="التنقل السفلي"
    >
      <div
        className="rafeeq-bottom-bar flex w-full min-w-0 max-w-full items-center justify-between overflow-hidden rounded-[28px] border border-white/60 px-2 py-2"
        dir="rtl"
      >
        {navItems.map((item) => {
          const isActive = item.key === active;
          const { Icon, href } = item;
          const content = (
            <>
              {isActive ? (
                <div className="rounded-full bg-[#EAF7FD] p-2 text-[#0E4A8A] shadow-sm transition-transform duration-200 ease-out scale-[1.06]">
                  <Icon className="h-5 w-5 shrink-0" strokeWidth={2.25} />
                </div>
              ) : (
                <Icon
                  className="h-5 w-5 shrink-0 transition-transform duration-200 ease-out"
                  strokeWidth={1.75}
                />
              )}
              <span
                className={`mt-1 min-w-0 w-full truncate text-center text-[11px] leading-none font-medium transition-colors duration-200 ease-out ${
                  isActive ? "text-[#0E4A8A]" : ""
                }`}
              >
                {item.label}
              </span>
            </>
          );
          return (
            <Link
              key={item.key}
              href={href}
              className={`flex flex-1 min-w-0 flex-col items-center justify-center overflow-hidden py-2 transition-all duration-200 ease-out ${
                !isActive ? "text-slate-400 hover:text-slate-600" : ""
              } ${animatingKey === item.key ? "animate-nav-icon-active" : ""}`}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}


