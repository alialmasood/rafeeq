"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { IconEye, IconEyeOff, IconLock, IconMail, IconPhone, IconUser } from "./FieldIcons";
import { LOGO_PATH, RAFEEQ_COLORS } from "@/lib/splash-config";

/** قائمة دول مع اسم البلد ومفتاح الاتصال */
const COUNTRY_PHONE_CODES: { name: string; code: string }[] = [
  { name: "السعودية", code: "+966" },
  { name: "مصر", code: "+20" },
  { name: "الإمارات", code: "+971" },
  { name: "الأردن", code: "+962" },
  { name: "الكويت", code: "+965" },
  { name: "البحرين", code: "+973" },
  { name: "قطر", code: "+974" },
  { name: "عُمان", code: "+968" },
  { name: "العراق", code: "+964" },
  { name: "اليمن", code: "+967" },
  { name: "لبنان", code: "+961" },
  { name: "سوريا", code: "+963" },
  { name: "فلسطين", code: "+970" },
  { name: "السودان", code: "+249" },
  { name: "المغرب", code: "+212" },
  { name: "الجزائر", code: "+213" },
  { name: "تونس", code: "+216" },
  { name: "ليبيا", code: "+218" },
  { name: "تركيا", code: "+90" },
  { name: "باكستان", code: "+92" },
  { name: "الهند", code: "+91" },
  { name: "بريطانيا", code: "+44" },
  { name: "الولايات المتحدة", code: "+1" },
  { name: "فرنسا", code: "+33" },
  { name: "ألمانيا", code: "+49" },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

type RegisterErrors = Partial<Record<"name" | "email" | "password" | "confirmPassword", string>>;

function validateRegister(data: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): RegisterErrors {
  const err: RegisterErrors = {};
  if (!data.name.trim()) err.name = "الاسم مطلوب";
  if (!data.email.trim()) err.email = "البريد الإلكتروني مطلوب";
  else if (!EMAIL_REGEX.test(data.email)) err.email = "أدخل بريدًا إلكترونيًا صحيحًا";
  if (!data.password) err.password = "كلمة المرور مطلوبة";
  else if (data.password.length < MIN_PASSWORD_LENGTH) err.password = `6 أحرف على الأقل`;
  if (data.password !== data.confirmPassword) err.confirmPassword = "كلمة المرور غير متطابقة";
  return err;
}

export function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+964");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitted(true);
    const nextErrors = validateRegister({ name, email, password, confirmPassword });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const doRegister = async () => {
      try {
        setSubmitting(true);
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: name,
            email,
            countryCode,
            phoneNumber,
            password,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (data?.errors && typeof data.errors === "object") {
            setErrors((prev) => ({ ...prev, ...(data.errors as RegisterErrors) }));
          }
          return;
        }

        router.push("/login");
      } finally {
        setSubmitting(false);
      }
    };

    void doRegister();
  };

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-12"
      style={{
        background:
          "linear-gradient(180deg, #FFFFFF 0%, #F7FCFD 30%, #E3F2FD 70%, #E8F4FC 100%)",
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{ background: RAFEEQ_COLORS.navy }}
        aria-hidden
      />
      <div
        className="absolute -top-20 -right-20 h-72 w-72 rounded-full opacity-[0.12]"
        style={{ background: RAFEEQ_COLORS.cyan }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-64 left-1/2 h-[24rem] w-[30rem] -translate-x-1/2 rounded-full"
        style={{
          background: RAFEEQ_COLORS.orange,
          opacity: 0.1,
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
        <div className="flex justify-center" style={{ marginBottom: 10 }}>
          <Link href="/" className="block">
            <Image
              src={LOGO_PATH}
              alt="رفيق"
              width={96}
              height={96}
              className="object-contain"
            />
          </Link>
        </div>

        <h1 className="rafeeq-title text-center" style={{ marginBottom: 6 }}>
          إنشاء حساب
        </h1>
        <p className="rafeeq-subtitle text-center" style={{ marginBottom: 28 }}>
          إنشئ حسابك لتحصل على رفيقك الشخصي في تنظيم حياتك اليومية.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="flex flex-col">
            <span className="rafeeq-label">الاسم الكامل</span>
            <div className="rafeeq-input-wrap">
              <span className="rafeeq-input-icon"><IconUser /></span>
              <input
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => { setName(e.target.value); if (errors.name) setErrors((p) => ({ ...p, name: undefined })); }}
                placeholder="أدخل اسمك"
                className={`rafeeq-input rafeeq-input-with-icon ${errors.name ? "rafeeq-input-invalid" : submitted && name.trim() ? "rafeeq-input-valid" : ""}`}
                required
              />
            </div>
            {errors.name && <p className="rafeeq-field-error" role="alert">{errors.name}</p>}
          </label>

          <label className="flex flex-col">
            <span className="rafeeq-label">البريد الإلكتروني</span>
            <div className="rafeeq-input-wrap">
              <span className="rafeeq-input-icon"><IconMail /></span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (errors.email) setErrors((p) => ({ ...p, email: undefined })); }}
                placeholder="أدخل بريدك الإلكتروني"
                className={`rafeeq-input rafeeq-input-with-icon ${errors.email ? "rafeeq-input-invalid" : submitted && EMAIL_REGEX.test(email) ? "rafeeq-input-valid" : ""}`}
                required
              />
            </div>
            {errors.email && <p className="rafeeq-field-error" role="alert">{errors.email}</p>}
          </label>

          <label className="flex flex-col">
            <span className="rafeeq-label">رقم الهاتف</span>
            <div className="rafeeq-phone-field">
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="rafeeq-phone-country"
                aria-label="مفتاح الدولة"
              >
                {COUNTRY_PHONE_CODES.map(({ name: countryName, code }) => (
                  <option key={code} value={code}>
                    {countryName} {code}
                  </option>
                ))}
              </select>
              <span className="rafeeq-phone-divider" aria-hidden />
              <div className="rafeeq-phone-input-wrap">
                <span className="rafeeq-input-icon"><IconPhone /></span>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ""))}
                  placeholder="رقم الهاتف"
                  className="rafeeq-phone-input rafeeq-phone-input-with-icon"
                />
              </div>
            </div>
          </label>

          <label className="flex flex-col">
            <span className="rafeeq-label">كلمة المرور</span>
            <div className="rafeeq-input-wrap">
              <span className="rafeeq-input-icon"><IconLock /></span>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); if (errors.password) setErrors((p) => ({ ...p, password: undefined })); if (errors.confirmPassword && e.target.value === confirmPassword) setErrors((p) => ({ ...p, confirmPassword: undefined })); }}
                placeholder="أدخل كلمة المرور"
                className={`rafeeq-input rafeeq-input-with-icon rafeeq-input-with-toggle ${errors.password ? "rafeeq-input-invalid" : submitted && password.length >= MIN_PASSWORD_LENGTH ? "rafeeq-input-valid" : ""}`}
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

          <label className="flex flex-col">
            <span className="rafeeq-label">تأكيد كلمة المرور</span>
            <div className="rafeeq-input-wrap">
              <span className="rafeeq-input-icon"><IconLock /></span>
              <input
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: undefined })); }}
                placeholder="أعد إدخال كلمة المرور"
                className={`rafeeq-input rafeeq-input-with-icon rafeeq-input-with-toggle ${errors.confirmPassword ? "rafeeq-input-invalid" : submitted && confirmPassword === password && password.length >= MIN_PASSWORD_LENGTH ? "rafeeq-input-valid" : ""}`}
                required
              />
              <button
                type="button"
                className="rafeeq-password-toggle"
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={showConfirmPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
              >
                {showConfirmPassword ? <IconEyeOff /> : <IconEye />}
              </button>
            </div>
            {errors.confirmPassword && <p className="rafeeq-field-error" role="alert">{errors.confirmPassword}</p>}
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full text-white transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-80"
            style={{
              marginTop: 10,
              height: 56,
              borderRadius: 16,
              fontWeight: 600,
              fontSize: 16,
              background: "linear-gradient(90deg, #2C5D8A, #4BB3C9)",
              boxShadow: "0 10px 20px rgba(0,0,0,0.08)",
            }}
          >
            {submitting ? "جارٍ إنشاء الحساب..." : "إنشاء حساب"}
          </button>
        </form>

        <p className="rafeeq-auth-link">
          لديك حساب؟{" "}
          <Link href="/login">تسجيل الدخول</Link>
        </p>
      </motion.main>
    </div>
  );
}
