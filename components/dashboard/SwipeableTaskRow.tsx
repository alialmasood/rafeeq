"use client";

import { useState, useRef } from "react";

const SWIPE_THRESHOLD = 72;
const MAX_DRAG = 120;

interface SwipeableTaskRowProps {
  taskId: string;
  isCompleted: boolean;
  showCheckAnim: boolean;
  onComplete: () => void;
  onPostpone: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}

export function SwipeableTaskRow({
  taskId,
  isCompleted,
  showCheckAnim,
  onComplete,
  onPostpone,
  onDelete,
  children,
}: SwipeableTaskRowProps) {
  const [offset, setOffset] = useState(0);
  const startX = useRef(0);
  const isDragging = useRef(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    isDragging.current = true;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current) return;
    const delta = e.touches[0].clientX - startX.current;
    // في RTL السحب لليمين (إكمال) = تحريك الإصبع لليسار = delta سالب
    const clamped = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, delta));
    setOffset(clamped);
  };

  const handleTouchEnd = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    // سحب لليمين (offset موجب) = إكمال
    if (offset > SWIPE_THRESHOLD) {
      onComplete();
      setOffset(0);
    } else if (offset < -SWIPE_THRESHOLD) {
      setOffset(0);
    } else {
      setOffset(0);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    startX.current = e.clientX;
    isDragging.current = true;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current) return;
    const delta = e.clientX - startX.current;
    const clamped = Math.max(-MAX_DRAG, Math.min(MAX_DRAG, delta));
    setOffset(clamped);
  };

  const handleMouseUp = () => {
    if (!isDragging.current) return;
    isDragging.current = false;
    if (offset > SWIPE_THRESHOLD) {
      onComplete();
      setOffset(0);
    } else {
      setOffset(0);
    }
  };

  return (
    <div
      className="relative overflow-hidden rounded-2xl"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseUp}
      onMouseUp={handleMouseUp}
    >
      {/* خلفية: يسار = إكمال (أخضر)، يمين = تأجيل + حذف — سحب لليمين يكشف اليسار = إكمال */}
      <div className="absolute inset-0 flex">
        <div className="flex w-36 shrink-0 items-center justify-center gap-2 bg-[#F59A23] px-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPostpone();
            }}
            className="rounded-lg bg-white/20 px-2.5 py-1.5 text-xs font-medium text-white"
          >
            تأجيل
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="rounded-lg bg-white/20 px-2.5 py-1.5 text-xs font-medium text-white"
          >
            حذف
          </button>
        </div>
        <div className="flex flex-1 items-center justify-center gap-2 bg-[#22C55E] px-4">
          <span className="text-sm font-semibold text-white">إكمال</span>
        </div>
      </div>

      {/* البطاقة المنزلقة */}
      <div
        className="relative transition-transform duration-150 ease-out"
        style={{
          transform: `translateX(${offset}px)`,
        }}
      >
        {children}
      </div>
    </div>
  );
}
