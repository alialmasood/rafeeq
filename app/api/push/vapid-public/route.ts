import { NextResponse } from "next/server";

/** GET: المفتاح العام VAPID (آمن للكشف — يُستخدم في المتصفح للاشتراك) */
export async function GET() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY;
  if (!publicKey) {
    return NextResponse.json(
      { ok: false, error: "VAPID غير مُعد" },
      { status: 503 }
    );
  }
  return NextResponse.json({ ok: true, publicKey });
}
