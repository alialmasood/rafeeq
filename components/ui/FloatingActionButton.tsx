"use client";

import { useState } from "react";
import {
  Bell,
  Calendar,
  CheckSquare,
  Lightbulb,
  NotebookPen,
} from "lucide-react";

interface FloatingActionButtonProps {
  onAction?: (actionKey: string) => void;
  ariaLabel?: string;
}

const createMenuItems = [
  {
    key: "task",
    label: "مهمة جديدة",
    Icon: CheckSquare,
    iconWrapClassName: "bg-blue-100 text-blue-700",
  },
  {
    key: "note",
    label: "ملاحظة",
    Icon: NotebookPen,
    iconWrapClassName: "bg-cyan-100 text-cyan-700",
  },
  {
    key: "meeting",
    label: "اجتماع",
    Icon: Calendar,
    iconWrapClassName: "bg-orange-100 text-orange-700",
  },
  {
    key: "reminder",
    label: "تذكير",
    Icon: Bell,
    iconWrapClassName: "bg-indigo-100 text-indigo-700",
  },
  {
    key: "idea",
    label: "فكرة",
    Icon: Lightbulb,
    iconWrapClassName: "bg-yellow-100 text-yellow-700",
  },
] as const;

function PlusIcon() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function FloatingActionButton({
  onAction,
  ariaLabel = "إجراء سريع",
}: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleToggle = () => setIsOpen((prev) => !prev);

  const handleAction = (key: string) => {
    onAction?.(key);
    setIsOpen(false);
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/10 backdrop-blur-sm"
          aria-hidden
          onClick={() => setIsOpen(false)}
        />
      )}

      <div className="fixed bottom-24 left-4 z-50">
        {isOpen && (
          <div
            className="absolute bottom-20 left-0 flex flex-col gap-3 animate-scaleIn"
            role="menu"
          >
            {createMenuItems.map((item) => (
              <button
                key={item.key}
                type="button"
                role="menuitem"
                onClick={() => handleAction(item.key)}
                className="cursor-pointer flex items-center gap-3 bg-white rounded-xl shadow-md border border-[#E7ECF3] px-4 py-3 text-right hover:shadow-lg transition"
              >
                <span
                  className={`grid h-9 w-9 place-items-center rounded-lg ${item.iconWrapClassName}`}
                  aria-hidden
                >
                  <item.Icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-medium text-[#15314B]">
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={handleToggle}
          aria-label={ariaLabel}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          className={`flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#0E4A8A] to-[#43C0D9] text-white shadow-[0_14px_28px_rgba(14,74,138,0.28)] transition-all duration-200 hover:scale-105 active:scale-[0.97] ${
            isOpen ? "rotate-45" : ""
          }`}
        >
          <PlusIcon />
        </button>
      </div>
    </>
  );
}
