"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import {
  getCurrentUserId,
  getCurrentUserName,
  setCurrentUserName,
} from "@/lib/auth-client";
import {
  User,
  LogOut,
  Mail,
  Phone,
  Lock,
  Loader2,
  Check,
  QrCode,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { RAFEEQ_USER_ID_KEY, RAFEEQ_USER_NAME_KEY, RAFEEQ_USER_AVATAR_KEY, setCurrentUserAvatar } from "@/lib/auth-client";
import QRCode from "qrcode";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl?: string;
}

export function AccountPageContent() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingName, setEditingName] = useState(false);
  const [editingPhone, setEditingPhone] = useState(false);
  const [nameValue, setNameValue] = useState("");
  const [phoneValue, setPhoneValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [hasCheckedAuth, setHasCheckedAuth] = useState(false);

  const fetchProfile = useCallback(async (uid: string | null) => {
    if (!uid) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/users/me", {
        headers: { "X-User-Id": uid },
      });
      const data = await res.json();
      if (data.ok && data.user) {
        const u = data.user;
        setProfile({
          id: u.id,
          fullName: u.fullName || "",
          email: u.email || "",
          phone: u.phone || "",
          avatarUrl: u.avatarUrl,
        });
        setNameValue(u.fullName || "");
        setPhoneValue(u.phone || "");
        if (u.avatarUrl) setCurrentUserAvatar(u.avatarUrl);
      } else {
        setProfile(null);
      }
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const uid = getCurrentUserId();
    setUserId(uid);
    setHasCheckedAuth(true);
    fetchProfile(uid);
  }, [fetchProfile]);

  useEffect(() => {
    const handler = () => fetchProfile(getCurrentUserId());
    window.addEventListener("rafeeq:avatar-updated", handler);
    return () => window.removeEventListener("rafeeq:avatar-updated", handler);
  }, [fetchProfile]);

  useEffect(() => {
    if (!profile?.id || typeof window === "undefined") return;
    const url = `${window.location.origin}/dashboard/team?addUserId=${profile.id}`;
    QRCode.toDataURL(url, { width: 256, margin: 2 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [profile?.id]);

  const handleSaveName = async () => {
    if (!userId || !nameValue.trim()) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/users/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-User-Id": userId,
        },
        body: JSON.stringify({ fullName: nameValue.trim() }),
      });
      const data = await res.json();
      if (data.ok) {
        setProfile((p) => (p ? { ...p, fullName: nameValue.trim() } : null));
        setCurrentUserName(nameValue.trim());
        setEditingName(false);
      } else {
        setSaveError(data.errors?.fullName || data.error || "فشل التحديث");
      }
    } catch {
      setSaveError("فشل التحديث");
    } finally {
      setSaving(false);
    }
  };

  const handleSavePhone = async () => {
    if (!userId) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/users/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-User-Id": userId,
        },
        body: JSON.stringify({ phone: phoneValue.trim() || null }),
      });
      const data = await res.json();
      if (data.ok) {
        setProfile((p) =>
          p ? { ...p, phone: phoneValue.trim() || "" } : null
        );
        setEditingPhone(false);
      } else {
        setSaveError(data.errors?.phone || data.error || "فشل التحديث");
      }
    } catch {
      setSaveError("فشل التحديث");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!oldPassword.trim()) err.oldPassword = "كلمة المرور الحالية مطلوبة";
    if (!newPassword || newPassword.length < 6)
      err.newPassword = "كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل";
    if (newPassword !== confirmPassword)
      err.confirmPassword = "كلمتا المرور غير متطابقتين";
    setPasswordErrors(err);
    if (Object.keys(err).length > 0) return;

    setChangingPassword(true);
    setPasswordErrors({});
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-User-Id": userId || "",
        },
        body: JSON.stringify({
          oldPassword: oldPassword.trim(),
          newPassword: newPassword.trim(),
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setPasswordSuccess(true);
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => {
          setShowPasswordModal(false);
          setPasswordSuccess(false);
        }, 1500);
      } else {
        setPasswordErrors(data.errors || { oldPassword: data.error || "فشل التغيير" });
      }
    } catch {
      setPasswordErrors({ oldPassword: "فشل تغيير كلمة المرور" });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(RAFEEQ_USER_ID_KEY);
      localStorage.removeItem(RAFEEQ_USER_NAME_KEY);
      localStorage.removeItem(RAFEEQ_USER_AVATAR_KEY);
    } catch {
      /* ignore */
    }
    router.push("/login");
  };

  if (!hasCheckedAuth) {
    return (
      <div className="mt-6 flex justify-center py-12" dir="rtl">
        <Loader2 className="h-8 w-8 animate-spin text-[#0E4A8A]" />
      </div>
    );
  }

  if (!userId) {
    return (
      <div
        className="mt-6 rounded-2xl bg-amber-50 p-4 text-center text-[14px] text-amber-800"
        dir="rtl"
      >
        سجّل الدخول لعرض وتعديل ملفك الشخصي.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mt-6 flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-[#0E4A8A]" />
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-4" dir="rtl">
      {saveError && (
        <div className="rounded-xl bg-red-50 p-3 text-[14px] text-red-700">
          {saveError}
        </div>
      )}

      {/* صورة الملف الشخصي - تُغيّر من القائمة في الهيدر */}
      {profile?.avatarUrl && (
        <div className="flex justify-center">
          <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-[#E7ECF3] shadow-sm">
            <Image src={profile.avatarUrl} alt="الصورة الشخصية" fill className="object-cover" unoptimized />
          </div>
        </div>
      )}

      {/* البريد الإلكتروني - للعرض فقط */}
      <div className="rounded-2xl border border-[#E7ECF3] bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B]">
            <Mail className="h-5 w-5" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#64748B]">البريد الإلكتروني</p>
            <p className="text-base font-medium text-[#15314B] truncate">
              {profile?.email || "—"}
            </p>
            <p className="mt-1 text-[12px] text-[#94A3B8]">لا يمكن تعديل البريد الإلكتروني</p>
          </div>
        </div>
      </div>

      {/* الاسم - قابل للتعديل */}
      <div className="rounded-2xl border border-[#E7ECF3] bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF7FD] text-[#0E4A8A]">
            <User className="h-5 w-5" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#64748B]">الاسم</p>
            {editingName ? (
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="text"
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                  className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-[14px] text-[#15314B] focus:border-[#0E4A8A] focus:outline-none focus:ring-1 focus:ring-[#0E4A8A]"
                  placeholder="الاسم الكامل"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveName}
                  disabled={saving || !nameValue.trim()}
                  className="flex items-center gap-1 rounded-lg bg-[#0E4A8A] px-3 py-2 text-[13px] font-medium text-white disabled:opacity-50"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  حفظ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingName(false);
                    setNameValue(profile?.fullName || "");
                  }}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-[13px] text-[#64748B]"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <p className="text-base font-medium text-[#15314B]">
                {profile?.fullName || "غير محدد"}
              </p>
            )}
            {!editingName && (
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="mt-2 text-[13px] font-medium text-[#0E4A8A]"
              >
                تعديل الاسم
              </button>
            )}
          </div>
        </div>
      </div>

      {/* رقم الهاتف - قابل للتعديل */}
      <div className="rounded-2xl border border-[#E7ECF3] bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EAF7FD] text-[#0E4A8A]">
            <Phone className="h-5 w-5" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[#64748B]">رقم الهاتف</p>
            {editingPhone ? (
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="tel"
                  value={phoneValue}
                  onChange={(e) => setPhoneValue(e.target.value)}
                  className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-[14px] text-[#15314B] focus:border-[#0E4A8A] focus:outline-none focus:ring-1 focus:ring-[#0E4A8A]"
                  placeholder="رقم الهاتف"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={handleSavePhone}
                  disabled={saving}
                  className="flex items-center gap-1 rounded-lg bg-[#0E4A8A] px-3 py-2 text-[13px] font-medium text-white disabled:opacity-50"
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                  حفظ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPhone(false);
                    setPhoneValue(profile?.phone || "");
                  }}
                  className="rounded-lg border border-[#E2E8F0] px-3 py-2 text-[13px] text-[#64748B]"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <p className="text-base font-medium text-[#15314B]" dir="ltr">
                {profile?.phone || "غير محدد"}
              </p>
            )}
            {!editingPhone && (
              <button
                type="button"
                onClick={() => setEditingPhone(true)}
                className="mt-2 text-[13px] font-medium text-[#0E4A8A]"
              >
                تعديل رقم الهاتف
              </button>
            )}
          </div>
        </div>
      </div>

      {/* تغيير كلمة المرور */}
      <button
        type="button"
        onClick={() => setShowPasswordModal(true)}
        className="flex w-full items-center gap-3 rounded-2xl border border-[#E7ECF3] bg-white p-4 text-right shadow-sm transition-colors hover:bg-[#F8FAFC]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#D97706]">
          <Lock className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="flex-1 text-right">
          <p className="font-medium text-[#15314B]">تغيير كلمة المرور</p>
          <p className="text-[13px] text-[#64748B]">تحديث كلمة المرور المستخدمة لتسجيل الدخول</p>
        </div>
      </button>

      {/* كود QR للمشاركة */}
      <button
        type="button"
        onClick={() => setShowQrModal(true)}
        className="flex w-full items-center gap-3 rounded-2xl border border-[#E7ECF3] bg-white p-4 text-right shadow-sm transition-colors hover:bg-[#F8FAFC]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D1FAE5] text-[#059669]">
          <QrCode className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="flex-1 text-right">
          <p className="font-medium text-[#15314B]">كود QR خاصتي</p>
          <p className="text-[13px] text-[#64748B]">شاركه لزميل ليضيفك لفريقه</p>
        </div>
      </button>

      {/* نافذة تغيير كلمة المرور */}
      {showPasswordModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => !changingPassword && setShowPasswordModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[#15314B]">تغيير كلمة المرور</h3>
            {passwordSuccess ? (
              <p className="mt-4 text-[14px] text-green-600">تم تغيير كلمة المرور بنجاح</p>
            ) : (
              <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
                <div>
                  <label className="block text-[13px] font-medium text-[#64748B]">كلمة المرور الحالية</label>
                  <input
                    type="password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-[14px] focus:border-[#0E4A8A] focus:outline-none focus:ring-1 focus:ring-[#0E4A8A]"
                    placeholder="••••••••"
                  />
                  {passwordErrors.oldPassword && (
                    <p className="mt-1 text-[12px] text-red-600">{passwordErrors.oldPassword}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#64748B]">كلمة المرور الجديدة</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-[14px] focus:border-[#0E4A8A] focus:outline-none focus:ring-1 focus:ring-[#0E4A8A]"
                    placeholder="••••••••"
                  />
                  {passwordErrors.newPassword && (
                    <p className="mt-1 text-[12px] text-red-600">{passwordErrors.newPassword}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[13px] font-medium text-[#64748B]">تأكيد كلمة المرور الجديدة</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-[14px] focus:border-[#0E4A8A] focus:outline-none focus:ring-1 focus:ring-[#0E4A8A]"
                    placeholder="••••••••"
                  />
                  {passwordErrors.confirmPassword && (
                    <p className="mt-1 text-[12px] text-red-600">{passwordErrors.confirmPassword}</p>
                  )}
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="flex-1 rounded-lg bg-[#0E4A8A] py-2.5 text-[14px] font-medium text-white disabled:opacity-50"
                  >
                    {changingPassword ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : "حفظ"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(false)}
                    disabled={changingPassword}
                    className="rounded-lg border border-[#E2E8F0] px-4 py-2.5 text-[14px] text-[#64748B]"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* نافذة كود QR */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="w-full max-w-xs rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-center text-lg font-bold text-[#15314B]">كود QR للمشاركة</h3>
            <p className="mt-2 text-center text-[13px] text-[#64748B]">
              شارك هذا الكود مع زميل ليضيفك لفريقه بسهولة
            </p>
            {qrDataUrl && (
              <div className="mt-4 flex justify-center">
                <img
                  src={qrDataUrl}
                  alt="كود QR للمشاركة"
                  className="rounded-xl border border-[#E2E8F0]"
                  width={256}
                  height={256}
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="mt-4 w-full rounded-lg bg-[#0E4A8A] py-2.5 text-[14px] font-medium text-white"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      {/* تسجيل الخروج */}
      <button
        type="button"
        onClick={handleLogout}
        className="flex w-full items-center gap-3 rounded-2xl border border-[#FEE2E2] bg-white p-4 text-right transition-colors hover:bg-[#FEF2F2]"
      >
        <LogOut className="h-5 w-5 shrink-0 text-[#B91C1C]" strokeWidth={2} />
        <span className="font-medium text-[#B91C1C]">تسجيل الخروج</span>
      </button>
    </div>
  );
}
