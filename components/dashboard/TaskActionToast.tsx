"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { RotateCcw } from "lucide-react";

export interface TaskActionToastProps {
  visible: boolean;
  message: string;
  onUndo: () => void;
  onDismiss?: () => void;
}

const TOAST_DURATION_MS = 6000;

export function TaskActionToast({ visible, message, onUndo, onDismiss }: TaskActionToastProps) {
  if (!visible || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 flex items-center gap-3 rounded-xl bg-[#15314B] text-white px-4 py-3 shadow-[0_8px_24px_rgba(21,49,75,0.35)] animate-in fade-in slide-in-from-bottom-4 duration-300 max-w-[calc(100vw-2rem)]"
      dir="rtl"
    >
      <span className="text-[15px] font-medium flex-1">{message}</span>
      <button
        type="button"
        onClick={() => { onUndo(); onDismiss?.(); }}
        className="flex items-center gap-1.5 rounded-lg bg-white/20 px-3 py-1.5 text-[13px] font-semibold hover:bg-white/30 transition-colors"
      >
        <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.5} />
        تراجع
      </button>
    </div>,
    document.body
  );
}

export function useToastAutoDismiss(visible: boolean, onDismiss: () => void, duration = TOAST_DURATION_MS) {
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(onDismiss, duration);
    return () => clearTimeout(t);
  }, [visible, onDismiss, duration]);
}
