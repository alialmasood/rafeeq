"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import React, { useEffect, useState, useCallback, useRef } from "react";
import { Archive, CheckCircle, Users, LogOut, User, ImageIcon, Loader2 } from "lucide-react";
import { RAFEEQ_USER_ID_KEY, RAFEEQ_USER_NAME_KEY, RAFEEQ_USER_AVATAR_KEY, getCurrentUserName, getCurrentUserId, getCurrentUserAvatar, setCurrentUserAvatar } from "@/lib/auth-client";
import { NotificationCenter } from "@/components/dashboard/NotificationCenter";

/** عتبة التمرير لظهور الخلفية والظل (px) */
const SCROLL_BLUR_THRESHOLD = 16;
/** عتبة التمرير للانتقال إلى الوضع المتقلص (لوقو + إشعارات) */
const SCROLL_THRESHOLD = 48;

const SENTINEL_ID = "header-scroll-sentinel";

/** ترحيب حسب الوقت مع اسم المستخدم (من قاعدة البيانات عند تسجيل الدخول). */
function getContextualGreeting(userName: string | null): string {
  const hour = new Date().getHours();
  const namePart = userName && userName.trim() ? `، ${userName.trim()}` : "";
  if (hour >= 5 && hour <= 11) return `صباح الخير${namePart}`;
  if (hour >= 12 && hour <= 20) return `مساء الخير${namePart}`;
  return `مساء هادئ${namePart}`;
}

/**
 * يقرأ مقدار التمرير: إن وُجد عنصر المرسل تحت الهيدر نستخدم موضعه (دقة أعلى)،
 * وإلا نستخدم window.scrollY.
 */
function getScrollState(): { scrolled: boolean; collapsed: boolean } {
  if (typeof window === "undefined") return { scrolled: false, collapsed: false };

  const sentinel = document.getElementById(SENTINEL_ID);
  if (sentinel) {
    const top = sentinel.getBoundingClientRect().top;
    return {
      scrolled: top < SCROLL_BLUR_THRESHOLD,
      collapsed: top < SCROLL_THRESHOLD,
    };
  }

  const y = Math.max(window.scrollY ?? 0, document.documentElement.scrollTop ?? 0);
  return {
    scrolled: y > SCROLL_BLUR_THRESHOLD,
    collapsed: y > SCROLL_THRESHOLD,
  };
}

export function DashboardHeader() {
  const [collapsed, setCollapsed] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const [userName, setUserName] = useState<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshAvatar = useCallback(() => {
    const url = getCurrentUserAvatar();
    setAvatarUrl(url);
  }, []);

  useEffect(() => {
    setUserName(getCurrentUserName());
    refreshAvatar();
  }, [refreshAvatar]);

  useEffect(() => {
    const handler = () => refreshAvatar();
    window.addEventListener("rafeeq:avatar-updated", handler);
    return () => window.removeEventListener("rafeeq:avatar-updated", handler);
  }, [refreshAvatar]);

  const fetchProfileForAvatar = useCallback(async () => {
    const uid = getCurrentUserId();
    if (!uid) return;
    try {
      const res = await fetch("/api/users/me", { headers: { "X-User-Id": uid } });
      const data = await res.json();
      if (data.ok && data.user?.avatarUrl) {
        setCurrentUserAvatar(data.user.avatarUrl);
        setAvatarUrl(data.user.avatarUrl);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!getCurrentUserAvatar() && getCurrentUserId()) {
      fetchProfileForAvatar();
    }
  }, [fetchProfileForAvatar]);

  const handleAvatarChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !getCurrentUserId()) return;
    const fd = new FormData();
    fd.append("avatar", file);
    setUploadingAvatar(true);
    fetch("/api/users/me/avatar", {
      method: "POST",
      headers: { "X-User-Id": getCurrentUserId()! },
      body: fd,
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.ok && data.avatarUrl) {
          setCurrentUserAvatar(data.avatarUrl);
          setAvatarUrl(data.avatarUrl);
          window.dispatchEvent(new CustomEvent("rafeeq:avatar-updated", { detail: { url: data.avatarUrl } }));
        }
      })
      .finally(() => setUploadingAvatar(false));
  }, []);

  const triggerAvatarInput = useCallback(() => {
    setProfileMenuOpen(false);
    fileInputRef.current?.click();
  }, []);

  const greeting = getContextualGreeting(userName);

  const handleLogout = useCallback(() => {
    try {
      localStorage.removeItem(RAFEEQ_USER_ID_KEY);
      localStorage.removeItem(RAFEEQ_USER_NAME_KEY);
      localStorage.removeItem(RAFEEQ_USER_AVATAR_KEY);
    } catch {
      /* ignore */
    }
    setProfileMenuOpen(false);
    router.push("/login");
  }, [router]);

  useEffect(() => {
    setProfileMenuOpen(false);
  }, [pathname]);

  const toggleProfileMenu = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    if (profileMenuOpen) {
      setProfileMenuOpen(false);
      return;
    }
    const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
    setMenuPosition({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
    setProfileMenuOpen(true);
  }, [profileMenuOpen]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        profileButtonRef.current?.contains(target) ||
        profileMenuRef.current?.contains(target)
      ) return;
      setProfileMenuOpen(false);
    }
    if (profileMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [profileMenuOpen]);

  const updateFromScroll = useCallback(() => {
    const state = getScrollState();
    setScrolled(state.scrolled);
    setCollapsed(state.collapsed);
  }, []);

  useEffect(() => {
    let rafId: number | undefined;
    const onScroll = () => {
      rafId = requestAnimationFrame(() => {
        updateFromScroll();
        rafId = undefined;
      });
    };
    const initialRaf = requestAnimationFrame(() => updateFromScroll());
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(initialRaf);
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, [updateFromScroll]);

  const headerBg = scrolled
    ? "bg-white/88 backdrop-blur-xl border-b border-[#E7ECF3] shadow-[0_6px_18px_rgba(15,23,42,0.05)]"
    : "bg-transparent border-b border-transparent";

  const headerPadding = collapsed
    ? "pt-1.5 pb-1"
    : scrolled
      ? "pt-2 pb-1.5"
      : "pt-3 pb-2";

  return (
    <header
      className={`sticky top-0 z-30 w-full min-w-0 max-w-full overflow-hidden px-5 transition-all duration-300 ease-out ${headerBg} ${headerPadding}`}
      dir="rtl"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        onChange={handleAvatarChange}
        aria-hidden
      />
      {/* لمسات خفيفة جدًا عند الأعلى فقط — تختفي عند التمرير */}
      {!scrolled && (
        <>
          <span className="pointer-events-none absolute -top-4 left-6 w-24 h-24 rounded-full bg-[#43C0D9]/06 blur-2xl" />
          <span className="pointer-events-none absolute -top-2 right-10 w-20 h-20 rounded-full bg-[#F59A23]/04 blur-2xl" />
        </>
      )}

      <div className="relative flex items-center justify-between gap-2 min-w-0 overflow-hidden">
        {collapsed ? (
          /* وضع متقلص: شعار + أيقونات (صورة شخصية تفتح القائمة) */
          <>
            <div className="relative h-8 w-auto min-w-[80px] flex shrink-0 items-center">
              <Image
                src="/rafeeq-logo.png"
                alt="رفيق"
                width={100}
                height={32}
                className="h-8 w-auto object-contain object-right"
                priority
              />
            </div>
            <div className="flex flex-1 min-w-0 items-center justify-end gap-2 text-[#15314B]">
              <div className="relative">
                <button
                  ref={profileButtonRef}
                  type="button"
                  onClick={toggleProfileMenu}
                  aria-label="فتح القائمة"
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex h-9 w-9 shrink-0 overflow-hidden rounded-full bg-[#15314B] text-white font-bold text-sm transition-all duration-200 ease-out hover:bg-[#0E4A8A] active:scale-95"
                >
                  {avatarUrl ? (
                    <Image src={avatarUrl} alt="" width={36} height={36} className="h-full w-full object-cover" unoptimized />
                  ) : (
                    "ع"
                  )}
                </button>
                {profileMenuOpen && typeof document !== "undefined" && createPortal(
                  <div
                    ref={profileMenuRef}
                    role="menu"
                    className="fixed min-w-[200px] rounded-xl bg-white py-1 shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-[#E7ECF3] z-[9999]"
                    dir="rtl"
                    style={{ top: menuPosition.top, right: menuPosition.right, left: "auto" }}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={triggerAvatarInput}
                      disabled={uploadingAvatar}
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[var(--text-primary)] hover:bg-[#F1F5F9] transition-colors text-right rounded-t-xl disabled:opacity-60"
                    >
                      {uploadingAvatar ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <ImageIcon className="h-4 w-4 shrink-0 text-[#64748B]" strokeWidth={2} />}
                      <span>{uploadingAvatar ? "جاري الرفع..." : "تغيير الصورة الشخصية"}</span>
                    </button>
                    <Link
                      href="/dashboard/tasks?tab=completed"
                      role="menuitem"
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[var(--text-primary)] hover:bg-[#F1F5F9] transition-colors text-right rounded-t-xl"
                      onClick={() => setProfileMenuOpen(false)}
                    >
                      <CheckCircle className="h-4 w-4 shrink-0 text-[#22C55E]" strokeWidth={2} />
                      <span>المهام المكتملة</span>
                    </Link>
                    <Link
                      href="/dashboard/tasks?tab=archived"
                      role="menuitem"
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[var(--text-primary)] hover:bg-[#F1F5F9] transition-colors text-right"
                      onClick={() => setProfileMenuOpen(false)}
                    >
                      <Archive className="h-4 w-4 shrink-0 text-[#64748B]" strokeWidth={2} />
                      <span>المهام المؤرشفة</span>
                    </Link>
                    <Link
                      href="/dashboard/team"
                      role="menuitem"
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[var(--text-primary)] hover:bg-[#F1F5F9] transition-colors text-right"
                      onClick={() => setProfileMenuOpen(false)}
                    >
                      <Users className="h-4 w-4 shrink-0 text-[#0E4A8A]" strokeWidth={2} />
                      <span>فريق العمل</span>
                    </Link>
                    <Link
                      href="/dashboard/account"
                      role="menuitem"
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[var(--text-primary)] hover:bg-[#F1F5F9] transition-colors text-right"
                      onClick={() => setProfileMenuOpen(false)}
                    >
                      <User className="h-4 w-4 shrink-0 text-[#64748B]" strokeWidth={2} />
                      <span>الحساب</span>
                    </Link>
                    <div className="border-t border-[#E2E8F0] my-1" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors text-right rounded-b-xl"
                    >
                      <LogOut className="h-4 w-4 shrink-0" strokeWidth={2} />
                      <span>تسجيل الخروج</span>
                    </button>
                  </div>,
                  document.body
                )}
              </div>
              <NotificationCenter />
              <button
                type="button"
                aria-label="المساعد الشخصي"
                className="inline-flex items-center justify-center rounded-full p-2 text-[#15314B] transition-all duration-200 ease-out hover:bg-[#EAF7FD] hover:text-[#0E4A8A] active:scale-95"
              >
                <Image
                  src="/logoblack.png"
                  alt="المساعد الشخصي رفيق"
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain"
                />
              </button>
            </div>
          </>
        ) : (
          /* وضع كامل: ترحيب + صورة شخصية (قائمة) + أيقونات */
          <>
            <div className="flex flex-1 min-w-0 items-center justify-end gap-3 text-right">
              <div className="relative">
                <button
                  ref={profileButtonRef}
                  type="button"
                  onClick={toggleProfileMenu}
                  aria-label="فتح القائمة"
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[#15314B] flex items-center justify-center text-white font-bold text-base transition-transform active:scale-95 hover:ring-2 hover:ring-[#0E4A8A]/30"
                >
                  {avatarUrl ? (
                    <Image src={avatarUrl} alt="" width={44} height={44} className="h-full w-full object-cover" unoptimized />
                  ) : (
                    "ع"
                  )}
                </button>
                {profileMenuOpen && typeof document !== "undefined" && createPortal(
                  <div
                    ref={profileMenuRef}
                    role="menu"
                    className="fixed min-w-[200px] rounded-xl bg-white py-1 shadow-[0_8px_24px_rgba(0,0,0,0.12)] border border-[#E7ECF3] z-[9999]"
                    dir="rtl"
                    style={{ top: menuPosition.top, right: menuPosition.right, left: "auto" }}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={triggerAvatarInput}
                      disabled={uploadingAvatar}
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[var(--text-primary)] hover:bg-[#F1F5F9] transition-colors text-right rounded-t-xl disabled:opacity-60"
                    >
                      {uploadingAvatar ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" /> : <ImageIcon className="h-4 w-4 shrink-0 text-[#64748B]" strokeWidth={2} />}
                      <span>{uploadingAvatar ? "جاري الرفع..." : "تغيير الصورة الشخصية"}</span>
                    </button>
                    <Link
                      href="/dashboard/tasks?tab=completed"
                      role="menuitem"
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[var(--text-primary)] hover:bg-[#F1F5F9] transition-colors text-right rounded-t-xl"
                      onClick={() => setProfileMenuOpen(false)}
                    >
                      <CheckCircle className="h-4 w-4 shrink-0 text-[#22C55E]" strokeWidth={2} />
                      <span>المهام المكتملة</span>
                    </Link>
                    <Link
                      href="/dashboard/tasks?tab=archived"
                      role="menuitem"
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[var(--text-primary)] hover:bg-[#F1F5F9] transition-colors text-right"
                      onClick={() => setProfileMenuOpen(false)}
                    >
                      <Archive className="h-4 w-4 shrink-0 text-[#64748B]" strokeWidth={2} />
                      <span>المهام المؤرشفة</span>
                    </Link>
                    <Link
                      href="/dashboard/team"
                      role="menuitem"
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[var(--text-primary)] hover:bg-[#F1F5F9] transition-colors text-right"
                      onClick={() => setProfileMenuOpen(false)}
                    >
                      <Users className="h-4 w-4 shrink-0 text-[#0E4A8A]" strokeWidth={2} />
                      <span>فريق العمل</span>
                    </Link>
                    <Link
                      href="/dashboard/account"
                      role="menuitem"
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[var(--text-primary)] hover:bg-[#F1F5F9] transition-colors text-right"
                      onClick={() => setProfileMenuOpen(false)}
                    >
                      <User className="h-4 w-4 shrink-0 text-[#64748B]" strokeWidth={2} />
                      <span>الحساب</span>
                    </Link>
                    <div className="border-t border-[#E2E8F0] my-1" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex items-center gap-2 w-full px-4 py-3 text-[14px] text-[#64748B] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors text-right rounded-b-xl"
                    >
                      <LogOut className="h-4 w-4 shrink-0" strokeWidth={2} />
                      <span>تسجيل الخروج</span>
                    </button>
                  </div>,
                  document.body
                )}
              </div>
              <div className="flex flex-1 min-w-0 flex-col">
                <p className="text-[18px] sm:text-[22px] leading-[1.3] font-bold tracking-tight text-[var(--text-primary)] truncate">
                  {greeting}
                </p>
                <p
                  className={`mt-0.5 text-[13px] sm:text-[14px] font-normal leading-[1.5] text-[var(--text-secondary)] whitespace-nowrap overflow-hidden transition-opacity duration-300 ease-out ${
                    scrolled ? "opacity-0" : "opacity-100"
                  }`}
                >
                  إليك ملخص يومك في رفيق
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#15314B] shrink-0">
              <NotificationCenter />
              <button
                type="button"
                aria-label="المساعد الشخصي"
                className="inline-flex items-center justify-center rounded-full p-2 text-[#15314B] transition-all duration-200 ease-out hover:bg-[#EAF7FD] hover:text-[#0E4A8A] active:scale-95"
              >
                <Image
                  src="/logoblack.png"
                  alt="المساعد الشخصي رفيق"
                  width={20}
                  height={20}
                  className="h-5 w-5 object-contain"
                />
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
