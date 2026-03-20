import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { dbPool } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      fullName,
      email,
      countryCode,
      phoneNumber,
      password,
    }: {
      fullName?: string;
      email?: string;
      countryCode?: string;
      phoneNumber?: string;
      password?: string;
    } = body || {};

    const errors: Record<string, string> = {};

    if (!fullName || !fullName.trim()) {
      errors.fullName = "الاسم مطلوب";
    }
    if (!email || !email.trim()) {
      errors.email = "البريد الإلكتروني مطلوب";
    }
    if (!password || password.length < 6) {
      errors.password = "كلمة المرور يجب أن تكون 6 أحرف على الأقل";
    }

    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ ok: false, errors }, { status: 400 });
    }

    const name = fullName!.trim();
    const emailVal = email!.trim();
    const client = await dbPool.connect();
    try {
      const existing = await client.query(
        `SELECT id FROM users WHERE email = $1 OR phone = $2 LIMIT 1`,
        [emailVal, phoneNumber || null],
      );

      if (existing.rowCount && existing.rows.length > 0) {
        return NextResponse.json(
          { ok: false, errors: { email: "يوجد حساب مسجل بهذا البريد أو رقم الهاتف" } },
          { status: 400 },
        );
      }

      const passwordHash = await bcrypt.hash(password!, 10);

      await client.query(
        `INSERT INTO users (id, full_name, email, phone, password_hash, role, is_active, created_at, updated_at)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, 'user', TRUE, NOW(), NOW())`,
        [name, emailVal, phoneNumber || null, passwordHash],
      );
    } finally {
      client.release();
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Register error", error);
    return NextResponse.json(
      { ok: false, message: "حدث خطأ غير متوقع أثناء إنشاء الحساب" },
      { status: 500 },
    );
  }
}

