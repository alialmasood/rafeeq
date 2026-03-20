import { NextResponse } from "next/server";
import { dbPool } from "@/lib/db";
import { ensureNotificationsTable } from "@/lib/notifications-db";
import {
  ensurePushSubscriptionsTable,
  getPushSubscriptionsByUser,
} from "@/lib/push-subscriptions-db";
import { sendPushToSubscription } from "@/lib/send-push";

type NotificationRow = {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  entity_type: string;
  entity_id: string | null;
};

/**
 * معالج الإشعارات المجدولة — يُستدعى كل دقيقة (مثلاً عبر Vercel Cron أو cron خارجي).
 * يفعّل الإشعارات التي scheduled_for <= now و sent_at فارغ، ويرسلها عبر Web Push.
 */
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ ok: false, error: "غير مصرح" }, { status: 401 });
    }

    const client = await dbPool.connect();
    try {
      await ensureNotificationsTable(client);
      await ensurePushSubscriptionsTable(client);

      const result = await client.query(
        `UPDATE notifications
         SET sent_at = CURRENT_TIMESTAMP
         WHERE scheduled_for IS NOT NULL AND sent_at IS NULL AND scheduled_for <= CURRENT_TIMESTAMP
         RETURNING id, user_id, title, body, entity_type, entity_id`
      );

      const rows = (result.rows ?? []) as NotificationRow[];
      let pushSent = 0;

      for (const row of rows) {
        const subs = await getPushSubscriptionsByUser(client, row.user_id);
        const url =
          row.entity_type === "task" && row.entity_id
            ? `/dashboard/tasks?taskId=${row.entity_id}`
            : "/dashboard";

        for (const sub of subs) {
          const ok = await sendPushToSubscription(sub, {
            title: row.title,
            body: row.body,
            url,
            tag: `rafeeq-${row.id}`,
            data: { id: row.id, entityId: row.entity_id },
          });
          if (ok) pushSent++;
        }
      }

      return NextResponse.json({
        ok: true,
        processed: rows.length,
        pushSent,
      });
    } finally {
      client.release();
    }
  } catch (e) {
    console.error("GET /api/cron/process-scheduled-notifications", e);
    return NextResponse.json({ ok: false, error: "فشل المعالجة" }, { status: 500 });
  }
}
