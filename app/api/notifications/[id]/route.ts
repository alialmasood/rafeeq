import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import { ensureNotificationsTable } from "@/lib/notifications-db";

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** DELETE: حذف إشعار واحد (للمالك فقط) */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = getCurrentUserId(request);
    if (!userId) {
      return NextResponse.json({ ok: false, error: "غير مصرح" }, { status: 401 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ ok: false, error: "معرف الإشعار مطلوب" }, { status: 400 });
    }

    const client = await dbPool.connect();
    try {
      await ensureNotificationsTable(client);
      const result = await client.query(
        `DELETE FROM notifications WHERE id = $1 AND user_id = $2 AND sent_at IS NOT NULL RETURNING id`,
        [id, userId]
      );
      if (result.rowCount === 0) {
        return NextResponse.json({ ok: false, error: "الإشعار غير موجود" }, { status: 404 });
      }
      return NextResponse.json({ ok: true });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("DELETE /api/notifications/[id]", e);
    return NextResponse.json({ ok: false, error: "فشل حذف الإشعار" }, { status: 500 });
  }
}
