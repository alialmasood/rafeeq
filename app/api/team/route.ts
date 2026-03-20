import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import { ensureUserTeamTable } from "@/lib/team-db";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** GET: جلب أعضاء فريق المستخدم الحالي */
export async function GET(request: Request) {
  try {
    const ownerId = getCurrentUserId(request);
    if (!ownerId) {
      return NextResponse.json({ ok: true, team: [] });
    }

    const client = await dbPool.connect();
    try {
      await ensureUserTeamTable(client);
      const result = await client.query(
        `SELECT u.id, u.full_name, u.email, u.phone, ut.created_at
         FROM user_team ut
         JOIN users u ON u.id = ut.member_id AND u.is_active = TRUE
         WHERE ut.owner_id = $1
         ORDER BY ut.created_at DESC`,
        [ownerId]
      );
      const team = (result.rows as { id: string; full_name: string; email: string; phone: string | null }[]).map(
        (r) => ({
          id: r.id,
          fullName: r.full_name,
          email: r.email,
          phone: r.phone ?? undefined,
        })
      );
      return NextResponse.json({ ok: true, team });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("GET /api/team", e);
    return NextResponse.json({ ok: false, error: "فشل جلب الفريق" }, { status: 500 });
  }
}

/** POST: إضافة عضو إلى فريق المستخدم الحالي */
export async function POST(request: Request) {
  try {
    const ownerId = getCurrentUserId(request);
    if (!ownerId) {
      return NextResponse.json({ ok: false, error: "المستخدم الحالي غير معروف" }, { status: 401 });
    }

    const body = await request.json();
    const memberId = (body as { memberId?: string }).memberId?.trim();
    if (!memberId) {
      return NextResponse.json({ ok: false, error: "معرف العضو مطلوب" }, { status: 400 });
    }
    if (ownerId === memberId) {
      return NextResponse.json({ ok: false, error: "لا يمكن إضافة نفسك للفريق" }, { status: 400 });
    }

    const client = await dbPool.connect();
    try {
      const memberExists = await client.query(
        `SELECT id FROM users WHERE id = $1 AND is_active = TRUE LIMIT 1`,
        [memberId]
      );
      if (!memberExists.rowCount || memberExists.rows.length === 0) {
        return NextResponse.json({ ok: false, error: "المستخدم غير موجود" }, { status: 404 });
      }
      await ensureUserTeamTable(client);
      await client.query(
        `INSERT INTO user_team (owner_id, member_id) VALUES ($1, $2)
         ON CONFLICT (owner_id, member_id) DO NOTHING`,
        [ownerId, memberId]
      );
      return NextResponse.json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("POST /api/team", e);
    return NextResponse.json({ ok: false, error: "فشل إضافة العضو" }, { status: 500 });
  }
}
