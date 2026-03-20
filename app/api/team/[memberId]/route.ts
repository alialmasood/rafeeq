import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import { ensureUserTeamTable } from "@/lib/team-db";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** DELETE: إزالة عضو من فريق المستخدم الحالي */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ memberId: string }> }
) {
  try {
    const ownerId = getCurrentUserId(request);
    if (!ownerId) {
      return NextResponse.json({ ok: false, error: "المستخدم الحالي غير معروف" }, { status: 401 });
    }

    const { memberId } = await params;
    if (!memberId) {
      return NextResponse.json({ ok: false, error: "معرف العضو مطلوب" }, { status: 400 });
    }

    const client = await dbPool.connect();
    try {
      await ensureUserTeamTable(client);
      await client.query(`DELETE FROM user_team WHERE owner_id = $1 AND member_id = $2`, [ownerId, memberId]);
      return NextResponse.json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("DELETE /api/team/[memberId]", e);
    return NextResponse.json({ ok: false, error: "فشل إزالة العضو" }, { status: 500 });
  }
}
