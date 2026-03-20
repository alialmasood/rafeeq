"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { BiometricLoginButton } from "./BiometricLoginButton";
import { IconEye, IconEyeOff, IconLock, IconMail } from "./FieldIcons";
import { LOGO_PATH, RAFEEQ_COLORS } from "@/lib/splash-config";
import { RAFEEQ_USER_ID_KEY, RAFEEQ_USER_NAME_KEY, RAFEEQ_USER_AVATAR_KEY } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type LoginErrors = Partial<Record<"email" | "password", string>>;

function validateLogin(data: { email: string; password: string }): LoginErrors {
  const err: LoginErrors = {};
  if (!data.email.trim()) err.email = "البريد الإلكتروني أو اسم المستخدم مطلوب";
  else if (data.email.includes("@") && !EMAIL_REGEX.test(data.email)) err.email = "أدخل بريدًا إلكترونيًا صحيحًا";
  if (!data.password) err.password = "كلمة المرور مطلوبة";
  return err;
}

export function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitted(true);
    const nextErrors = validateLogin({ email, password });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const doLogin = async () => {
      try {
        setSubmitting(true);
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: email,
            password,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (data?.errors && typeof data.errors === "object") {
            setErrors((prev) => ({ ...prev, ...(data.errors as LoginErrors) }));
          }
          return;
        }

        if (data.userId) {
          try {
            localStorage.setItem(RAFEEQ_USER_ID_KEY, data.userId);
            if (data.fullName != null && String(data.fullName).trim()) {
              localStorage.setItem(RAFEEQ_USER_NAME_KEY, String(data.fullName).trim());
            }
            if (data.avatarUrl != null && String(data.avatarUrl).trim()) {
              localStorage.setItem(RAFEEQ_USER_AVATAR_KEY, String(data.avatarUrl).trim());
            } else {
              localStorage.removeItem(RAFEEQ_USER_AVATAR_KEY);
            }
          } catch {
            /* ignore */
          }
        }
        router.push("/dashboard");
      } finally {
        setSubmitting(false);
      }
    };

    void doLogin();
  };

  const handleBiometric = () => {
    // TODO: استدعاء WebAuthn getAssertion وربط مع الخادم
  };

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-12"
      style={{
        background:
          "linear-gradient(180deg, #FFFFFF 0%, #F7FCFD 30%, #E3F2FD 70%, #E8F4FC 100%)",
      }}
    >
      {/* لمسة لونية خفيفة جدًا */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{ background: RAFEEQ_COLORS.navy }}
        aria-hidden
      />
      {/* دائرة علوية يمين — لون سماوي مع blur ناعم */}
      <div
        className="pointer-events-none absolute -top-32 -right-32 h-[28rem] w-[28rem] rounded-full"
        style={{
          background: "#6EC1D6",
          opacity: 0.22,
          filter: "blur(35px)",
        }}
        aria-hidden
      />
      {/* دائرة سفلية — تنزل أكثر، أفتح، blur أوضح حتى لا تقترب من المحتوى */}
      <div
        className="pointer-events-none absolute -bottom-64 left-1/2 h-[24rem] w-[30rem] -translate-x-1/2 rounded-full"
        style={{
          background: "#EDE6D9",
          opacity: 0.12,
          filter: "blur(52px)",
        }}
        aria-hidden
      />

      <motion.main
        className="relative z-10 w-full max-w-sm"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.5,
          ease: [0.25, 0.46, 0.45, 0.94],
        }}
      >
        {/* الشعار */}
        <div className="flex justify-center" style={{ marginBottom: 12 }}>
          <Link href="/" className="block">
            <Image
              src={LOGO_PATH}
              alt="رفيق"
              width={100}
              height={100}
              className="object-contain"
            />
          </Link>
        </div>

        {/* عنوان ترحيبي */}
        <h1 className="rafeeq-title mb-2 text-center">
          مرحبًا بعودتك
        </h1>
        <p className="rafeeq-subtitle mb-8 text-center">
          سجّل الدخول إلى رفيق
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col">
            <span className="rafeeq-label">البريد الإلكتروني أو اسم المستخدم</span>
            <div className="rafeeq-input-wrap">
              <span className="rafeeq-input-icon"><IconMail /></span>
              <input
                type="text"
                inputMode="email"
                autoComplete="username email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (errors.email) setErrors((p) => ({ ...p, email: undefined })); }}
                placeholder="أدخل بريدك أو اسم المستخدم"
                className={`rafeeq-input rafeeq-input-with-icon ${errors.email ? "rafeeq-input-invalid" : submitted && email.trim() && (!email.includes("@") || EMAIL_REGEX.test(email)) ? "rafeeq-input-valid" : ""}`}
                required
              />
            </div>
            {errors.email && <p className="rafeeq-field-error" role="alert">{errors.email}</p>}
          </label>

          <label className="flex flex-col">
            <span className="rafeeq-label">كلمة المرور</span>
            <div className="rafeeq-input-wrap">
              <span className="rafeeq-input-icon"><IconLock /></span>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); if (errors.password) setErrors((p) => ({ ...p, password: undefined })); }}
                placeholder="أدخل كلمة المرور"
                className={`rafeeq-input rafeeq-input-with-icon rafeeq-input-with-toggle ${errors.password ? "rafeeq-input-invalid" : submitted && password ? "rafeeq-input-valid" : ""}`}
                required
              />
              <button
                type="button"
                className="rafeeq-password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              >
                {showPassword ? <IconEyeOff /> : <IconEye />}
              </button>
            </div>
            {errors.password && <p className="rafeeq-field-error" role="alert">{errors.password}</p>}
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full text-white transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-80"
            style={{
              height: 56,
              borderRadius: 16,
              fontWeight: 600,
              fontSize: 16,
              background: "linear-gradient(90deg, #2C5D8A, #4BB3C9)",
              boxShadow: "0 10px 20px rgba(0,0,0,0.08)",
            }}
          >
            {submitting ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
          </button>
        </form>

        {/* رابط إنشاء حساب */}
        <p className="rafeeq-auth-link">
          ليس لديك حساب؟{" "}
          <Link href="/register">إنشاء حساب</Link>
        </p>

        {/* فاصل "أو" */}
        <div className="my-6 flex items-center gap-3">
          <span
            className="h-px flex-1"
            style={{ background: RAFEEQ_COLORS.skyLight }}
          />
          <span className="rafeeq-subtitle font-medium">
            أو
          </span>
          <span
            className="h-px flex-1"
            style={{ background: RAFEEQ_COLORS.skyLight }}
          />
        </div>

        <BiometricLoginButton onPress={handleBiometric} />
      </motion.main>
    </div>
  );
}
