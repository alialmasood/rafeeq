"use client";

import { useState, useEffect, useCallback } from "react";
import { X, Users, Loader2, Check } from "lucide-react";
import { getCurrentUserId } from "@/lib/auth-client";
import type { TeamMember } from "./TeamPageContent";

interface ShareTaskModalProps {
  open: boolean;
  onClose: () => void;
  taskId: string | null;
  taskTitle?: string;
  /** مشاركة المهمة مع قائمة معرّفات المستخدمين (يُستدعى ثم تُغلق النافذة) */
  onShare: (userIds: string[]) => void;
}

export function ShareTaskModal({ open, onClose, taskId, taskTitle, onShare }: ShareTaskModalProps) {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const fetchTeam = useCallback(async () => {
    const uid = getCurrentUserId();
    if (!uid) {
      setTeam([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/team", { headers: { "X-User-Id": uid } });
      const data = await res.json();
      if (data.ok && Array.isArray(data.team)) setTeam(data.team);
      else setTeam([]);
    } catch {
      setTeam([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setSelectedIds(new Set());
      void fetchTeam();
    }
  }, [open, fetchTeam]);

  const toggleMember = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleShare = async () => {
    if (!taskId || selectedIds.size === 0) return;
    setSubmitting(true);
    try {
      onShare(Array.from(selectedIds));
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" dir="rtl">
      <div
        className="w-full max-w-md rounded-t-2xl bg-white shadow-xl sm:rounded-2xl flex flex-col max-h-[85vh]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-task-title"
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] p-4 shrink-0">
          <h2 id="share-task-title" className="text-lg font-bold text-[#15314B]">
            مشاركة / إسناد المهمة
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-[#64748B] hover:bg-[#F1F5F9]"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {taskTitle && (
          <p className="px-4 pb-2 text-[14px] text-[#64748B] shrink-0">
            اختر عضواً أو أكثر لمشاركة المهمة: «{taskTitle}»
          </p>
        )}
        <div className="overflow-y-auto p-4 flex-1 min-h-0">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-[#64748B]">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-[14px]">جاري تحميل الفريق...</span>
            </div>
          ) : team.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center">
              <Users className="mx-auto h-10 w-10 text-[#94A3B8]" />
              <p className="mt-2 text-[14px] font-medium text-[#64748B]">لا يوجد أعضاء في فريقك</p>
              <p className="mt-1 text-[13px] text-[#94A3B8]">
                اذهب إلى صفحة فريق العمل وأضف أشخاصاً ثم ارجع لمشاركة المهمة.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {team.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => toggleMember(m.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-right transition-colors ${
                      selectedIds.has(m.id)
                        ? "border-[#0E4A8A] bg-[#0E4A8A]/05"
                        : "border-[#E2E8F0] hover:bg-[#F1F5F9] hover:border-[#0E4A8A]/20"
                    }`}
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#E2E8F0] bg-white text-white">
                      {selectedIds.has(m.id) ? (
                        <Check className="h-4 w-4 text-[#0E4A8A]" strokeWidth={3} />
                      ) : (
                        <span className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#15314B]">{m.fullName}</p>
                      <p className="truncate text-[13px] text-[#64748B]">{m.email}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t border-[#E2E8F0] p-4 shrink-0">
          <button
            type="button"
            onClick={handleShare}
            disabled={loading || selectedIds.size === 0 || submitting}
            className="w-full rounded-xl bg-[#0E4A8A] py-3 text-[15px] font-bold text-white shadow-md transition-opacity disabled:opacity-50"
          >
            {submitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                جاري المشاركة...
              </span>
            ) : (
              `مشاركة مع ${selectedIds.size} عضو`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
