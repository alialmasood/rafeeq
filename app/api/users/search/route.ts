import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";

/** GET: بحث عن مستخدمين مسجلين بالاسم أو البريد أو رقم الهاتف */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim();
    if (!q || q.length < 2) {
      return NextResponse.json({ ok: true, users: [] });
    }

    const client = await dbPool.connect();
    try {
      const pattern = `%${q.replace(/%/g, "\\%")}%`;
      const result = await client.query(
        `SELECT id, full_name, email, phone
         FROM users
         WHERE is_active = TRUE
           AND (full_name ILIKE $1 OR email ILIKE $1 OR phone LIKE $1)
         ORDER BY full_name
         LIMIT 20`,
        [pattern]
      );
      const users = (result.rows as { id: string; full_name: string; email: string; phone: string | null }[]).map(
        (r) => ({
          id: r.id,
          fullName: r.full_name,
          email: r.email,
          phone: r.phone ?? undefined,
        })
      );
      return NextResponse.json({ ok: true, users });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("GET /api/users/search", e);
    return NextResponse.json({ ok: false, error: "فشل البحث" }, { status: 500 });
  }
}
