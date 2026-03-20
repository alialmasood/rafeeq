import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbPool } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      identifier,
      password,
    }: {
      identifier?: string;
      password?: string;
    } = body || {};

    const errors: Record<string, string> = {};

    if (!identifier || !identifier.trim()) {
      errors.email = "البريد الإلكتروني أو رقم الهاتف مطلوب";
    }
    if (!password) {
      errors.password = "كلمة المرور مطلوبة";
    }

    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ ok: false, errors }, { status: 400 });
    }

    const id = identifier!.trim();
    const client = await dbPool.connect();
    let userRow: { id: string; password_hash: string; full_name: string } | null = null;
    try {
      const isEmail = id.includes("@");
      const query = isEmail
        ? `SELECT id, password_hash, full_name FROM users WHERE email = $1 LIMIT 1`
        : `SELECT id, password_hash, full_name FROM users WHERE phone = $1 LIMIT 1`;

      const result = await client.query(query, [id]);
      if (!result.rowCount || result.rows.length === 0) {
        return NextResponse.json(
          { ok: false, errors: { email: "بيانات الدخول غير صحيحة" } },
          { status: 400 },
        );
      }

      userRow = result.rows[0] as { id: string; password_hash: string; full_name: string };
    } finally {
      client.release();
    }

    const isValid = await bcrypt.compare(password!, userRow!.password_hash);
    if (!isValid) {
      return NextResponse.json(
        { ok: false, errors: { password: "كلمة المرور غير صحيحة" } },
        { status: 400 },
      );
    }

    // نرجع معرف المستخدم والاسم لاستخدامهما في الهيدر
    const fullName = userRow!.full_name != null && String(userRow!.full_name).trim() !== "" ? String(userRow!.full_name).trim() : null;
    return NextResponse.json({
      ok: true,
      userId: userRow!.id,
      fullName,
    }, { status: 200 });
  } catch (error) {
    console.error("Login error", error);
    return NextResponse.json(
      { ok: false, message: "حدث خطأ غير متوقع أثناء تسجيل الدخول" },
      { status: 500 },
    );
  }
}

