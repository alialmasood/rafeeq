"use client";

import { useState, useEffect } from "react";
import { BIOMETRIC_LOGIN_ENABLED } from "@/lib/splash-config";

interface BiometricLoginButtonProps {
  /** تفعيل/تعطيل من الواجهة (يُضاف على دعم المتصفح) */
  enabled?: boolean;
  onPress?: () => void;
  className?: string;
}

/**
 * يتحقق من دعم WebAuthn / البصمة في المتصفح.
 * جاهز للربط مع الخادم لاحقًا عبر PublicKeyCredential.
 */
function isBiometricSupported(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.PublicKeyCredential !== undefined &&
    typeof window.PublicKeyCredential === "function"
  );
}

export function BiometricLoginButton({
  enabled = BIOMETRIC_LOGIN_ENABLED,
  onPress,
  className = "",
}: BiometricLoginButtonProps) {
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(isBiometricSupported());
  }, []);

  const show = enabled && supported;
  if (!show) return null;

  return (
    <button
      type="button"
      onClick={onPress}
      className={`rafeeq-biometric-btn ${className}`.trim()}
      aria-label="الدخول بالبصمة"
    >
      <BiometricIcon />
      <span>الدخول بالبصمة</span>
    </button>
  );
}

function BiometricIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 11c0 1.66-1.34 3-3 3s-3-1.34-3-3 1.34-3 3-3 3 1.34 3 3z" />
      <path d="M17 11c0 1.66-1.34 3-3 3s-3-1.34-3-3 1.34-3 3-3 3 1.34 3 3z" />
      <path d="M12 14v4" />
      <path d="M10 18h4" />
      <path d="M6 14v-1a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v1" />
    </svg>
  );
}
