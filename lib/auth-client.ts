/** مفتاح تخزين معرف المستخدم الحالي (بعد تسجيل الدخول). */
export const RAFEEQ_USER_ID_KEY = "rafeeq_user_id";
/** مفتاح تخزين اسم المستخدم (من حقل الاسم في تسجيل الحساب). */
export const RAFEEQ_USER_NAME_KEY = "rafeeq_user_name";
/** مفتاح تخزين رابط الصورة الشخصية. */
export const RAFEEQ_USER_AVATAR_KEY = "rafeeq_user_avatar";

export function getCurrentUserId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(RAFEEQ_USER_ID_KEY);
  } catch {
    return null;
  }
}

export function getCurrentUserName(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(RAFEEQ_USER_NAME_KEY);
  } catch {
    return null;
  }
}

export function getCurrentUserAvatar(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(RAFEEQ_USER_AVATAR_KEY);
  } catch {
    return null;
  }
}

/** تحديث الصورة الشخصية المخزنة محلياً */
export function setCurrentUserAvatar(url: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (url != null && String(url).trim()) {
      localStorage.setItem(RAFEEQ_USER_AVATAR_KEY, String(url).trim());
    } else {
      localStorage.removeItem(RAFEEQ_USER_AVATAR_KEY);
    }
  } catch {
    /* ignore */
  }
}

/** تحديث الاسم المخزن محلياً بعد تعديل الملف الشخصي */
export function setCurrentUserName(name: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (name != null && String(name).trim()) {
      localStorage.setItem(RAFEEQ_USER_NAME_KEY, String(name).trim());
    } else {
      localStorage.removeItem(RAFEEQ_USER_NAME_KEY);
    }
  } catch {
    /* ignore */
  }
}
