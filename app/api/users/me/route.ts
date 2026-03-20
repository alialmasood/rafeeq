import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbPool } from "@/lib/db";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** GET: جلب ملف المستخدم الحالي */
export async function GET(request: Request) {
  try {
    const userId = getCurrentUserId(request);
    if (!userId) {
      return NextResponse.json({ ok: false, error: "غير مصرح" }, { status: 401 });
    }

    const client = await dbPool.connect();
    try {
      const result = await client.query(
        `SELECT id, full_name, email, phone FROM users WHERE id = $1 AND is_active = TRUE LIMIT 1`,
        [userId]
      );
      if (!result.rowCount || result.rows.length === 0) {
        return NextResponse.json({ ok: false, error: "المستخدم غير موجود" }, { status: 404 });
      }
      const row = result.rows[0] as { id: string; full_name: string; email: string; phone: string | null };
      let avatarUrl: string | undefined;
      try {
        const av = await client.query(
          `SELECT avatar_url FROM users WHERE id = $1 LIMIT 1`,
          [userId]
        );
        avatarUrl = (av.rows[0] as { avatar_url?: string | null })?.avatar_url ?? undefined;
      } catch {
        avatarUrl = undefined;
      }
      return NextResponse.json({
        ok: true,
        user: {
          id: row.id,
          fullName: row.full_name,
          email: row.email,
          phone: row.phone ?? "",
          avatarUrl,
        },
      });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("GET /api/users/me", e);
    return NextResponse.json({ ok: false, error: "فشل جلب الملف الشخصي" }, { status: 500 });
  }
}

/** PATCH: تحديث الاسم و/أو رقم الهاتف */
export async function PATCH(request: Request) {
  try {
    const userId = getCurrentUserId(request);
    if (!userId) {
      return NextResponse.json({ ok: false, error: "غير مصرح" }, { status: 401 });
    }

    const body = await request.json();
    const { fullName, phone } = body as { fullName?: string; phone?: string };

    const updates: string[] = [];
    const values: (string | null)[] = [];
    let idx = 1;

    if (typeof fullName === "string") {
      const trimmed = fullName.trim();
      if (!trimmed) {
        return NextResponse.json({ ok: false, errors: { fullName: "الاسم مطلوب" } }, { status: 400 });
      }
      updates.push(`full_name = $${idx++}`);
      values.push(trimmed);
    }

    if (Object.prototype.hasOwnProperty.call(body, "phone")) {
      const phoneVal = phone === "" || phone == null ? null : String(phone).trim();
      if (phoneVal !== null) {
        const clientCheck = await dbPool.connect();
        try {
          const existing = await clientCheck.query(
            `SELECT id FROM users WHERE phone = $1 AND id != $2 LIMIT 1`,
            [phoneVal, userId]
          );
          if (existing.rowCount && existing.rows.length > 0) {
            return NextResponse.json(
              { ok: false, errors: { phone: "رقم الهاتف مستخدم من حساب آخر" } },
              { status: 400 }
            );
          }
        } finally {
          clientCheck.release();
        }
      }
      updates.push(`phone = $${idx++}`);
      values.push(phoneVal);
    }

    if (updates.length === 0) {
      return NextResponse.json({ ok: false, error: "لا توجد بيانات للتحديث" }, { status: 400 });
    }

    updates.push(`updated_at = NOW()`);
    values.push(userId);

    const client = await dbPool.connect();
    try {
      await client.query(
        `UPDATE users SET ${updates.join(", ")} WHERE id = $${idx}`,
        values
      );
      const result = await client.query(
        `SELECT full_name, email, phone FROM users WHERE id = $1 LIMIT 1`,
        [userId]
      );
      const row = result.rows[0] as { full_name: string; email: string; phone: string | null };
      return NextResponse.json({
        ok: true,
        user: {
          fullName: row.full_name,
          email: row.email,
          phone: row.phone ?? "",
        },
      });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("PATCH /api/users/me", e);
    return NextResponse.json({ ok: false, error: "فشل تحديث الملف الشخصي" }, { status: 500 });
  }
}
