"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { X, ChevronDown, ChevronUp, Calendar, Flag, FolderOpen, Repeat, Bell, UserPlus, Paperclip, FileText, Loader2, Check, Image, File, Trash2 } from "lucide-react";
import { parseSmartTaskInput } from "@/lib/smart-task-input";

const DRAFT_STORAGE_KEY = "rafeeq_add_task_draft";
const CLOSE_ANIMATION_MS = 220;
const SAVE_LOADING_MS = 500;
const TOAST_DURATION_MS = 2500;

export interface AddTaskFormData {
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  dueDate: string;
  dueTime: string;
  reminder: boolean;
  reminderTime: string;
  reminderPreset: string;
  recurring: boolean;
  recurringType: string;
  shared: boolean;
  assignedTo: string;
  notes: string;
  attachmentUrls?: string[];
}

const defaultFormData: AddTaskFormData = {
  title: "",
  description: "",
  category: "",
  priority: "medium",
  status: "active",
  dueDate: "",
  dueTime: "",
  reminder: false,
  reminderTime: "",
  reminderPreset: "",
  recurring: false,
  recurringType: "",
  shared: false,
  assignedTo: "",
  notes: "",
};

const CATEGORIES = ["عمل", "شخصي", "اجتماعات", "متابعة", "إدارية", "عروض", "تقارير", "بريد"];
const PRIORITIES = [
  { value: "high", label: "عالية" },
  { value: "medium", label: "متوسطة" },
  { value: "low", label: "منخفضة" },
];
const RECURRING_OPTIONS = [
  { value: "", label: "بدون تكرار" },
  { value: "daily", label: "يومي" },
  { value: "weekly", label: "أسبوعي" },
  { value: "custom", label: "مخصص" },
];
const REMINDER_OPTIONS = [
  { value: "", label: "بدون تذكير" },
  { value: "10min", label: "قبل 10 دقائق" },
  { value: "1hour", label: "قبل ساعة" },
  { value: "1day", label: "قبل يوم" },
];

/** تاريخ اليوم بصيغة YYYY-MM-DD */
function getTodayISO(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}
/** غدًا */
function getTomorrowISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}
/** نهاية هذا الأسبوع (السبت) */
function getThisWeekEndISO(): string {
  const d = new Date();
  const day = d.getDay(); // 0 أحد .. 6 سبت
  const daysUntilSaturday = (6 - day + 7) % 7; // 0 إذا اليوم سبت
  d.setDate(d.getDate() + daysUntilSaturday);
  return d.toISOString().slice(0, 10);
}

/** الوقت الحالي بصيغة HH:mm (لحد أدنى وقت عند اختيار اليوم) */
function getNowTimeISO(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** بيانات المهمة عند التعديل (من القائمة أو من الـ API) */
export interface EditTaskData {
  id: string;
  title: string;
  description?: string;
  category?: string;
  priority: string;
  status?: string;
  dueDate?: string | null;
  dueTime?: string | null;
  notes?: string;
  attachmentUrls?: string[];
}

interface AddTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSave?: (data: AddTaskFormData) => void;
  editTask?: EditTaskData | null;
}

const ACCEPT_FILE_TYPES = "image/jpeg,image/png,image/gif,image/webp,application/pdf,.doc,.docx,text/plain,text/csv";
const MAX_ATTACHMENT_SIZE_MB = 10;
const MAX_ATTACHMENT_FILES = 10;

export function AddTaskModal({ open, onClose, onSave, editTask }: AddTaskModalProps) {
  const [form, setForm] = useState<AddTaskFormData>(defaultFormData);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [showTitleError, setShowTitleError] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [existingAttachmentUrls, setExistingAttachmentUrls] = useState<string[]>([]);
  const [removedAttachmentUrls, setRemovedAttachmentUrls] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleInputRef = useRef<HTMLTextAreaElement>(null);
  const smartParseTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const draftSaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // عند الفتح: وضع التعديل (تعيين من editTask) أو استعادة المسودة + Auto Focus
  useEffect(() => {
    if (open) {
      setShowTitleError(false);
      setIsClosing(false);
      setRestoredDraft(false);
      setAttachmentFiles([]);
      setRemovedAttachmentUrls([]);
      if (editTask) {
        const urls = (editTask as EditTaskData).attachmentUrls ?? (editTask as { attachments?: string[] }).attachments ?? [];
        setExistingAttachmentUrls(Array.isArray(urls) ? urls : []);
        setForm({
          ...defaultFormData,
          title: editTask.title ?? "",
          description: editTask.description ?? "",
          category: editTask.category ?? "",
          priority: editTask.priority ?? "medium",
          status: editTask.status ?? "active",
          dueDate: editTask.dueDate ?? "",
          dueTime: editTask.dueTime ?? "",
          notes: editTask.notes ?? "",
        });
      } else {
        setExistingAttachmentUrls([]);
        try {
          const raw = typeof window !== "undefined" ? localStorage.getItem(DRAFT_STORAGE_KEY) : null;
          if (raw) {
            const draft = JSON.parse(raw) as AddTaskFormData;
            if (draft && (draft.title?.trim() || draft.description?.trim())) {
              const today = getTodayISO();
              const nowTime = getNowTimeISO();
              const dueDate = draft.dueDate && draft.dueDate < today ? today : draft.dueDate;
              const dueTime =
                dueDate === today && draft.dueTime && draft.dueTime < nowTime ? nowTime : draft.dueTime;
              setForm({ ...defaultFormData, ...draft, dueDate, dueTime });
              setRestoredDraft(true);
            } else {
              setForm(defaultFormData);
            }
          } else {
            setForm(defaultFormData);
          }
        } catch {
          setForm(defaultFormData);
        }
      }
      setDetailsExpanded(false);
      document.body.style.overflow = "hidden";
      const focusTimer = setTimeout(() => titleInputRef.current?.focus(), 280);
      return () => {
        document.body.style.overflow = "";
        clearTimeout(focusTimer);
        if (smartParseTimeoutRef.current) clearTimeout(smartParseTimeoutRef.current);
      };
    }
    document.body.style.overflow = "";
    return () => {
      if (smartParseTimeoutRef.current) clearTimeout(smartParseTimeoutRef.current);
    };
  }, [open, editTask?.id]);

  // إخفاء تنبيه "تم استعادة مسودة" بعد 4 ثوانٍ
  useEffect(() => {
    if (!restoredDraft) return;
    const t = setTimeout(() => setRestoredDraft(false), 4000);
    return () => clearTimeout(t);
  }, [restoredDraft]);

  // Auto Save Draft: حفظ المسودة عند تغيير النموذج (debounced) — لا نحفظ مسودة في وضع التعديل
  useEffect(() => {
    if (!open || editTask) return;
    const hasContent = form.title.trim() || form.description.trim() || form.notes.trim();
    if (!hasContent) return;
    if (draftSaveTimeoutRef.current) clearTimeout(draftSaveTimeoutRef.current);
    draftSaveTimeoutRef.current = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
      } catch {
        /* ignore */
      }
      draftSaveTimeoutRef.current = null;
    }, 500);
    return () => {
      if (draftSaveTimeoutRef.current) clearTimeout(draftSaveTimeoutRef.current);
    };
  }, [open, editTask, form]);

  const update = useCallback((key: keyof AddTaskFormData, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const addAttachmentFiles = useCallback((files: FileList | File[]) => {
    const list = Array.from(files ?? []);
    const valid: File[] = [];
    for (const f of list) {
      if (f.size > MAX_ATTACHMENT_SIZE_MB * 1024 * 1024) continue;
      valid.push(f);
    }
    setAttachmentFiles((prev) => {
      const next = [...prev, ...valid].slice(0, MAX_ATTACHMENT_FILES);
      return next;
    });
  }, []);

  const removeAttachmentFile = useCallback((index: number) => {
    setAttachmentFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const removeExistingAttachment = useCallback((url: string) => {
    setRemovedAttachmentUrls((prev) => (prev.includes(url) ? prev : [...prev, url]));
  }, []);

  const undoRemoveAttachment = useCallback((url: string) => {
    setRemovedAttachmentUrls((prev) => prev.filter((u) => u !== url));
  }, []);

  const currentExistingUrls = existingAttachmentUrls.filter((u) => !removedAttachmentUrls.includes(u));

  /** استخراج التاريخ والوقت من النص تلقائياً (Smart Input) — لا نعيّن تاريخاً ماضياً */
  const applySmartParse = useCallback(
    (text: string) => {
      const parsed = parseSmartTaskInput(text);
      const today = getTodayISO();
      const date = parsed.date != null && parsed.date >= today ? parsed.date : parsed.date != null ? today : undefined;
      setForm((prev) => ({
        ...prev,
        ...(date != null && { dueDate: date }),
        ...(parsed.time != null && { dueTime: parsed.time }),
      }));
    },
    []
  );

  const handleTitleChange = (value: string) => {
    if (showTitleError) setShowTitleError(false);
    update("title", value);
    if (smartParseTimeoutRef.current) clearTimeout(smartParseTimeoutRef.current);
    smartParseTimeoutRef.current = setTimeout(() => {
      if (value.trim()) applySmartParse(value);
      smartParseTimeoutRef.current = null;
    }, 400);
  };

  /** ضغطة واحدة: تحديد التاريخ و/أو الأولوية */
  const applyQuickAction = (type: "today" | "tomorrow" | "this_week" | "urgent") => {
    if (type === "today") {
      update("dueDate", getTodayISO());
      update("dueTime", form.dueTime || "09:00");
    } else if (type === "tomorrow") {
      update("dueDate", getTomorrowISO());
      update("dueTime", form.dueTime || "09:00");
    } else if (type === "this_week") {
      update("dueDate", getThisWeekEndISO());
      update("dueTime", form.dueTime || "09:00");
    } else {
      // عاجلة → أولوية عالية
      update("priority", "high");
    }
  };

  /** إخفاء Toast تلقائياً */
  useEffect(() => {
    if (!showToast) return;
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setShowToast(false);
      toastTimeoutRef.current = null;
    }, TOAST_DURATION_MS);
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, [showToast]);

  /** Validation + Loading خفيف + Toast عند الحفظ */
  const handleSave = async (andAddAnother: boolean) => {
    if (!form.title.trim()) {
      setShowTitleError(true);
      titleInputRef.current?.focus();
      if (titleInputRef.current) {
        titleInputRef.current.classList.add("animate-shake");
        setTimeout(() => titleInputRef.current?.classList.remove("animate-shake"), 400);
      }
      return;
    }
    setShowTitleError(false);
    setIsSaving(true);
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    let uploadedUrls: string[] = [];
    if (attachmentFiles.length > 0) {
      try {
        const fd = new FormData();
        attachmentFiles.forEach((f) => fd.append("files", f));
        const uploadRes = await fetch("/api/upload", { method: "POST", body: fd });
        const uploadData = await uploadRes.json();
        if (uploadData?.ok && Array.isArray(uploadData.urls)) {
          uploadedUrls = uploadData.urls;
        }
      } catch {
        /* continue without new attachments */
      }
    }
    const allAttachmentUrls = [...currentExistingUrls, ...uploadedUrls];
    let dataToSave: AddTaskFormData = { ...form, attachmentUrls: allAttachmentUrls.length > 0 ? allAttachmentUrls : undefined };
    if (!editTask) {
      const today = getTodayISO();
      const nowTime = getNowTimeISO();
      const dueDate = form.dueDate && form.dueDate < today ? today : form.dueDate;
      const dueTime =
        dueDate === today && form.dueTime && form.dueTime < nowTime ? nowTime : form.dueTime;
      dataToSave = { ...dataToSave, dueDate, dueTime };
    }
    const saveResult = onSave?.(dataToSave);
    if (saveResult && typeof (saveResult as Promise<unknown>)?.then === "function") {
      await (saveResult as Promise<unknown>);
    }
    await new Promise((r) => setTimeout(r, SAVE_LOADING_MS));
    setIsSaving(false);
    setShowToast(true);
    if (!andAddAnother) {
      setTimeout(() => handleClose(), 300);
    } else if (!editTask) {
      setForm({ ...defaultFormData, title: "", description: "" });
      setAttachmentFiles([]);
      setExistingAttachmentUrls([]);
      setRemovedAttachmentUrls([]);
    }
  };

  /** إغلاق مع Animation ناعم */
  const handleClose = useCallback(() => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
      setIsClosing(false);
    }, CLOSE_ANIMATION_MS);
  }, [onClose]);

  if (!open) return null;

  return (
    <>
      {/* Overlay — يختفي بنعومة عند الإغلاق */}
      <div
        role="presentation"
        className={`fixed inset-0 z-50 bg-black/40 transition-opacity duration-200 ${isClosing ? "opacity-0" : ""}`}
        aria-hidden
        onClick={handleClose}
      />
      {/* Bottom Sheet — ينزلق للأسفل عند الإغلاق */}
      <div
        role="dialog"
        aria-modal
        aria-label={editTask ? "تعديل المهمة" : "إنشاء مهمة جديدة"}
        className={`fixed inset-x-0 bottom-0 z-50 flex flex-col rounded-t-3xl bg-white shadow-[0_-8px_32px_rgba(0,0,0,0.12)] max-h-[92vh] ${isClosing ? "animate-slide-down-bottom" : "animate-slide-up-bottom"}`}
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* مقبض */}
        <div className="shrink-0 flex justify-center pt-2 pb-1">
          <div className="w-10 h-1 rounded-full bg-[#E2E8F0]" aria-hidden />
        </div>

        {/* الهيدر */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 pb-3">
          <h2 className="text-lg font-bold text-[#15314B]">{editTask ? "تعديل المهمة" : "إنشاء مهمة جديدة"}</h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#6C7A89] hover:bg-[#F1F5F9] hover:text-[#15314B] transition-colors"
          >
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
        </div>

        {/* المحتوى — قابل للتمرير */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6">
          {/* حقل العنوان — Core UX + تنبيه التحقق */}
          <div className="mb-4">
            {restoredDraft && (
              <p className="mb-2 text-[13px] text-[#0E4A8A] bg-[#EAF7FD] rounded-[10px] px-3 py-2" role="status">
                تم استعادة مسودة سابقة
              </p>
            )}
            <textarea
              ref={titleInputRef}
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="اكتب المهمة... مثل: اجتماع مع فريق العمل غدًا 10 صباحًا"
              rows={2}
              autoComplete="off"
              className={`w-full min-h-[52px] py-3 px-4 text-[16px] font-medium leading-[1.5] text-[#15314B] placeholder:text-[#94A3B8] rounded-[12px] bg-[#f8fafc] border resize-none transition-all focus:outline-none focus:shadow-[0_0_0_2px_rgba(59,130,246,0.15)] ${
                showTitleError ? "border-[#EF4444]/60 shadow-[0_0_0_2px_rgba(239,68,68,0.12)]" : "border-[#e2e8f0]/60 focus:border-[#3b82f6]/40"
              }`}
              aria-invalid={showTitleError}
              aria-describedby={showTitleError ? "title-error" : undefined}
            />
            {showTitleError && (
              <p id="title-error" className="mt-1.5 text-[13px] text-[#EF4444]" role="alert">
                أدخل عنوان المهمة
              </p>
            )}
          </div>

          {/* وصف المهمة — ما المطلوب إنجازه أو تفاصيل المهمة */}
          <div className="mb-4">
            <label htmlFor="task-description" className="block text-[13px] font-medium text-[#475569] mb-1.5">
              وصف المهمة
            </label>
            <textarea
              id="task-description"
              value={form.description}
              onChange={(e) => update("description", e.target.value)}
              placeholder="ما المطلوب إنجازه؟ أو تفاصيل المهمة..."
              rows={2}
              className="w-full rounded-[12px] bg-[#f8fafc] border border-[#e2e8f0]/50 px-4 py-2.5 text-[14px] text-[#15314B] placeholder:text-[#94A3B8] focus:border-[#0E4A8A]/30 focus:outline-none focus:ring-2 focus:ring-[#0E4A8A]/10 resize-none transition-all"
            />
          </div>

          {/* أزرار سريعة: اليوم، غدًا، هذا الأسبوع، عاجلة — feedback أوضح عند التحديد + scale عند الضغط */}
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              type="button"
              onClick={() => applyQuickAction("today")}
              className={`inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2.5 text-[13px] font-medium transition-all duration-150 active:scale-[0.96] ${
                form.dueDate === getTodayISO()
                  ? "bg-[#EAF7FD] text-[#0E4A8A] border border-[#0E4A8A]/20 shadow-sm"
                  : "bg-[#f8fafc] text-[#64748B] border border-transparent hover:bg-[#f1f5f9] hover:text-[#475569]"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" strokeWidth={2} />
              اليوم
            </button>
            <button
              type="button"
              onClick={() => applyQuickAction("tomorrow")}
              className={`inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2.5 text-[13px] font-medium transition-all duration-150 active:scale-[0.96] ${
                form.dueDate === getTomorrowISO()
                  ? "bg-[#EAF7FD] text-[#0E4A8A] border border-[#0E4A8A]/20 shadow-sm"
                  : "bg-[#f8fafc] text-[#64748B] border border-transparent hover:bg-[#f1f5f9] hover:text-[#475569]"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" strokeWidth={2} />
              غدًا
            </button>
            <button
              type="button"
              onClick={() => applyQuickAction("this_week")}
              className={`inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2.5 text-[13px] font-medium transition-all duration-150 active:scale-[0.96] ${
                form.dueDate === getThisWeekEndISO()
                  ? "bg-[#EAF7FD] text-[#0E4A8A] border border-[#0E4A8A]/20 shadow-sm"
                  : "bg-[#f8fafc] text-[#64748B] border border-transparent hover:bg-[#f1f5f9] hover:text-[#475569]"
              }`}
            >
              <Calendar className="h-3.5 w-3.5" strokeWidth={2} />
              هذا الأسبوع
            </button>
            <button
              type="button"
              onClick={() => applyQuickAction("urgent")}
              className={`inline-flex items-center gap-1.5 rounded-[12px] px-4 py-2.5 text-[13px] font-medium transition-all duration-150 active:scale-[0.96] ${
                form.priority === "high"
                  ? "bg-amber-200/90 text-amber-900 border border-amber-400/30 shadow-sm"
                  : "bg-[#f8fafc] text-[#64748B] border border-transparent hover:bg-[#f1f5f9] hover:text-[#475569]"
              }`}
            >
              <Flag className="h-3.5 w-3.5" strokeWidth={2} />
              عاجلة
            </button>
          </div>

          {/* تفاصيل إضافية (قابلة للتوسيع) */}
          <div className="rounded-[12px] bg-[#f8fafc]/80 border border-[#e2e8f0]/50 overflow-hidden">
            <button
              type="button"
              onClick={() => setDetailsExpanded((e) => !e)}
              className="w-full flex items-center justify-between gap-2 px-4 py-3.5 text-right bg-transparent hover:bg-[#f1f5f9]/60 transition-colors rounded-[12px]"
              aria-expanded={detailsExpanded}
            >
              <span className="text-[14px] font-medium text-[#475569]">تفاصيل إضافية</span>
              {detailsExpanded ? (
                <ChevronUp className="h-4 w-4 text-[#64748B]" strokeWidth={2} />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#64748B]" strokeWidth={2} />
              )}
            </button>
            {detailsExpanded && (
              <div className="px-4 pb-4 pt-3 space-y-5 border-t border-[#e2e8f0]/50">
                {/* 📅 التاريخ والوقت */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#475569]">
                    <Calendar className="h-3.5 w-3.5" strokeWidth={2} />
                    التاريخ والوقت
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={form.dueDate}
                      min={editTask ? undefined : getTodayISO()}
                      onChange={(e) => update("dueDate", e.target.value)}
                      className="w-full rounded-[12px] bg-[#f8fafc] border border-[#e2e8f0]/50 px-4 py-2.5 text-[14px] text-[#15314B] focus:border-[#0E4A8A]/30 focus:outline-none focus:ring-2 focus:ring-[#0E4A8A]/10 transition-all"
                      aria-label="التاريخ (لا يقبل الماضي)"
                    />
                    <input
                      type="time"
                      value={form.dueTime}
                      min={editTask || form.dueDate !== getTodayISO() ? undefined : getNowTimeISO()}
                      onChange={(e) => update("dueTime", e.target.value)}
                      className="w-full rounded-[12px] bg-[#f8fafc] border border-[#e2e8f0]/50 px-4 py-2.5 text-[14px] text-[#15314B] focus:border-[#0E4A8A]/30 focus:outline-none focus:ring-2 focus:ring-[#0E4A8A]/10 transition-all"
                      aria-label="الوقت (لا يقبل الماضي عند اختيار اليوم)"
                    />
                  </div>
                </div>

                {/* 🎯 الأولوية — أزرار صغيرة */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#475569]">
                    <Flag className="h-3.5 w-3.5" strokeWidth={2} />
                    الأولوية
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {PRIORITIES.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => update("priority", p.value)}
                        className={`rounded-[12px] px-4 py-2.5 text-[12px] font-medium transition-colors ${
                          form.priority === p.value
                            ? p.value === "high"
                              ? "bg-amber-100 text-amber-800"
                              : p.value === "medium"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-slate-200 text-slate-700"
                            : "bg-[#f8fafc] text-[#64748B] hover:bg-[#f1f5f9] hover:text-[#475569] border border-[#e2e8f0]/40"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 🧩 التصنيف — أزرار */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#475569]">
                    <FolderOpen className="h-3.5 w-3.5" strokeWidth={2} />
                    التصنيف
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => update("category", form.category === c ? "" : c)}
                        className={`rounded-[12px] px-4 py-2.5 text-[12px] font-medium transition-colors ${
                          form.category === c
                            ? "bg-[#0E4A8A]/12 text-[#0E4A8A]"
                            : "bg-[#f8fafc] text-[#64748B] hover:bg-[#f1f5f9] hover:text-[#475569] border border-[#e2e8f0]/40"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 🔁 التكرار */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#475569]">
                    <Repeat className="h-3.5 w-3.5" strokeWidth={2} />
                    التكرار
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {RECURRING_OPTIONS.map((r) => (
                      <button
                        key={r.value || "none"}
                        type="button"
                        onClick={() => {
                          update("recurringType", r.value);
                          update("recurring", !!r.value);
                        }}
                        className={`rounded-[12px] px-4 py-2.5 text-[12px] font-medium transition-colors ${
                          form.recurringType === r.value
                            ? "bg-[#0E4A8A]/12 text-[#0E4A8A]"
                            : "bg-[#f8fafc] text-[#64748B] hover:bg-[#f1f5f9] hover:text-[#475569] border border-[#e2e8f0]/40"
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 🔔 التذكير */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#475569]">
                    <Bell className="h-3.5 w-3.5" strokeWidth={2} />
                    التذكير
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {REMINDER_OPTIONS.map((r) => (
                      <button
                        key={r.value || "none"}
                        type="button"
                        onClick={() => {
                          update("reminderPreset", r.value);
                          update("reminder", !!r.value);
                          if (r.value) update("reminderTime", r.value);
                        }}
                        className={`rounded-[12px] px-4 py-2.5 text-[12px] font-medium transition-colors ${
                          form.reminderPreset === r.value
                            ? "bg-[#0E4A8A]/12 text-[#0E4A8A]"
                            : "bg-[#f8fafc] text-[#64748B] hover:bg-[#f1f5f9] hover:text-[#475569] border border-[#e2e8f0]/40"
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 👤 إسناد المهمة */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#475569]">
                    <UserPlus className="h-3.5 w-3.5" strokeWidth={2} />
                    إسناد المهمة
                  </span>
                  <div className="rounded-[12px] bg-[#f8fafc] border border-[#e2e8f0]/40 border-dashed px-4 py-3 text-[13px] text-[#94A3B8]">
                    إسناد لأحد أعضاء الفريق (قريباً)
                  </div>
                </div>

                {/* 📎 مرفقات */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#475569]">
                    <Paperclip className="h-3.5 w-3.5" strokeWidth={2} />
                    مرفقات
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPT_FILE_TYPES}
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = e.target.files;
                      if (files?.length) addAttachmentFiles(files);
                      e.target.value = "";
                    }}
                  />
                  <div
                    role="button"
                    tabIndex={0}
                    className="rounded-[12px] bg-[#f8fafc] border border-[#e2e8f0]/40 border-dashed px-4 py-4 text-center text-[13px] text-[#94A3B8] hover:border-[#0E4A8A]/30 hover:bg-[#f1f5f9] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0E4A8A]/20"
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInputRef.current?.click(); } }}
                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.classList.add("border-[#0E4A8A]/40", "bg-[#EAF7FD]"); }}
                    onDragLeave={(e) => { e.currentTarget.classList.remove("border-[#0E4A8A]/40", "bg-[#EAF7FD]"); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.currentTarget.classList.remove("border-[#0E4A8A]/40", "bg-[#EAF7FD]");
                      const files = e.dataTransfer.files;
                      if (files?.length) addAttachmentFiles(files);
                    }}
                  >
                    اسحب الصور أو الملفات هنا أو انقر لرفع (حد أقصى {MAX_ATTACHMENT_SIZE_MB} ميجا للملف)
                  </div>
                  {(currentExistingUrls.length > 0 || attachmentFiles.length > 0) && (
                    <div className="space-y-2 mt-2">
                      {currentExistingUrls.map((url) => (
                        <div key={url} className="flex items-center gap-2 rounded-[10px] bg-[#f1f5f9] border border-[#e2e8f0]/50 px-3 py-2">
                          {/\.(jpe?g|png|gif|webp)$/i.test(url) ? (
                            <img src={url} alt="" className="h-10 w-10 rounded object-cover shrink-0" />
                          ) : (
                            <span className="h-10 w-10 rounded bg-[#e2e8f0] flex items-center justify-center shrink-0">
                              <File className="h-5 w-5 text-[#64748B]" />
                            </span>
                          )}
                          <span className="flex-1 min-w-0 truncate text-[13px] text-[#475569]" title={url}>{url.split("/").pop() ?? url}</span>
                          <button type="button" onClick={() => removeExistingAttachment(url)} className="p-1.5 rounded-full text-[#64748B] hover:bg-[#e2e8f0] hover:text-[#dc2626]" aria-label="إزالة المرفق">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                      {removedAttachmentUrls.map((url) => (
                        <div key={url} className="flex items-center gap-2 rounded-[10px] bg-[#fef2f2] border border-[#fecaca]/50 px-3 py-2 opacity-75">
                          <File className="h-5 w-5 text-[#94A3B8] shrink-0" />
                          <span className="flex-1 min-w-0 truncate text-[13px] text-[#94A3B8]">{url.split("/").pop() ?? url}</span>
                          <button type="button" onClick={() => undoRemoveAttachment(url)} className="text-[13px] text-[#0E4A8A] font-medium">تراجع</button>
                        </div>
                      ))}
                      {attachmentFiles.map((file, i) => (
                        <div key={`${file.name}-${i}`} className="flex items-center gap-2 rounded-[10px] bg-[#EAF7FD] border border-[#0E4A8A]/20 px-3 py-2">
                          {file.type.startsWith("image/") ? (
                            <span className="h-10 w-10 rounded bg-[#e2e8f0] flex items-center justify-center shrink-0">
                              <Image className="h-5 w-5 text-[#64748B]" />
                            </span>
                          ) : (
                            <span className="h-10 w-10 rounded bg-[#e2e8f0] flex items-center justify-center shrink-0">
                              <File className="h-5 w-5 text-[#64748B]" />
                            </span>
                          )}
                          <span className="flex-1 min-w-0 truncate text-[13px] text-[#475569]">{file.name}</span>
                          <button type="button" onClick={() => removeAttachmentFile(i)} className="p-1.5 rounded-full text-[#64748B] hover:bg-[#e2e8f0] hover:text-[#dc2626]" aria-label="إزالة الملف">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 📝 ملاحظات إضافية — ليست وصف المهمة، بل نقاط جانبية أو تذكيرات */}
                <div className="space-y-2">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#475569]">
                    <FileText className="h-3.5 w-3.5" strokeWidth={2} />
                    ملاحظات إضافية
                  </span>
                  <textarea
                    value={form.notes}
                    onChange={(e) => update("notes", e.target.value)}
                    placeholder="نقاط جانبية، تذكيرات لنفسك، أو أي ملاحظة لا تدخل في وصف المهمة..."
                    rows={2}
                    className="w-full rounded-[12px] bg-[#f8fafc] border border-[#e2e8f0]/50 px-4 py-2.5 text-[14px] text-[#15314B] placeholder:text-[#94A3B8] focus:border-[#0E4A8A]/30 focus:outline-none focus:ring-2 focus:ring-[#0E4A8A]/10 resize-none transition-all"
                  />
                </div>
              </div>
            )}
          </div>

          {/* زر الحفظ — Sticky دائمًا في الأسفل + ظل خفيف فوقه */}
          <div className="sticky bottom-0 mt-6 pt-4 -mx-4 px-4 pb-2 bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={!form.title.trim() || isSaving}
              className="w-full rounded-[12px] bg-[#0E4A8A] px-4 py-3.5 text-[15px] font-semibold text-white hover:bg-[#0c3d73] active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none transition-all flex items-center justify-center gap-2 min-h-[48px] shadow-sm"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" strokeWidth={2.5} aria-hidden />
                  <span>جاري الحفظ...</span>
                </>
              ) : (
                "حفظ المهمة"
              )}
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={!form.title.trim() || isSaving}
              className="w-full mt-2 rounded-[12px] bg-[#f8fafc] border border-[#e2e8f0]/50 px-4 py-3 text-[14px] font-medium text-[#475569] hover:bg-[#f1f5f9] transition-colors disabled:opacity-50 disabled:pointer-events-none"
            >
              حفظ وإضافة أخرى
            </button>
          </div>
        </div>
      </div>

      {/* Toast: تم إنشاء/تحديث المهمة */}
      {showToast &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 z-[100] -translate-x-1/2 flex items-center gap-2 rounded-[12px] bg-[#22C55E] text-white px-4 py-3 shadow-[0_8px_24px_rgba(34,197,94,0.35)] animate-toast-in max-w-[calc(100vw-2rem)]"
            dir="rtl"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20">
              <Check className="h-4 w-4" strokeWidth={2.5} />
            </span>
            <span className="text-[15px] font-medium">{editTask ? "تم تحديث المهمة" : "تم إنشاء المهمة"}</span>
          </div>,
          document.body
        )}
    </>
  );
}
