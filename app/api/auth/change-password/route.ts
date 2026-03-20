import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbPool } from "@/lib/db";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** POST: تغيير كلمة المرور */
export async function POST(request: Request) {
  try {
    const userId = getCurrentUserId(request);
    if (!userId) {
      return NextResponse.json({ ok: false, error: "غير مصرح" }, { status: 401 });
    }

    const body = await request.json();
    const { oldPassword, newPassword } = body as { oldPassword?: string; newPassword?: string };

    const errors: Record<string, string> = {};
    if (!oldPassword || !oldPassword.trim()) {
      errors.oldPassword = "كلمة المرور الحالية مطلوبة";
    }
    if (!newPassword || newPassword.length < 6) {
      errors.newPassword = "كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل";
    }
    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ ok: false, errors }, { status: 400 });
    }

    const client = await dbPool.connect();
    try {
      const result = await client.query(
        `SELECT password_hash FROM users WHERE id = $1 AND is_active = TRUE LIMIT 1`,
        [userId]
      );
      if (!result.rowCount || result.rows.length === 0) {
        return NextResponse.json({ ok: false, error: "المستخدم غير موجود" }, { status: 404 });
      }
      const row = result.rows[0] as { password_hash: string };
      const isValid = await bcrypt.compare(oldPassword!.trim(), row.password_hash);
      if (!isValid) {
        return NextResponse.json(
          { ok: false, errors: { oldPassword: "كلمة المرور الحالية غير صحيحة" } },
          { status: 400 }
        );
      }

      const passwordHash = await bcrypt.hash(newPassword!.trim(), 10);
      await client.query(
        `UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
        [passwordHash, userId]
      );
      return NextResponse.json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("POST /api/auth/change-password", e);
    return NextResponse.json(
      { ok: false, error: "فشل تغيير كلمة المرور" },
      { status: 500 }
    );
  }
}
