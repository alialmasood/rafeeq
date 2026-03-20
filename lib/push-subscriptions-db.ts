/**
 * جدول اشتراكات Web Push — لتوصيل الإشعارات حتى عند إغلاق التطبيق.
 */

export interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export async function ensurePushSubscriptionsTable(client: {
  query: (q: string) => Promise<unknown>;
}) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL,
      endpoint VARCHAR(1024) NOT NULL,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      user_agent VARCHAR(500),
      created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(endpoint)
    )
  `);
  await client.query(`
    CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user ON push_subscriptions(user_id)
  `);
}

export async function savePushSubscription(
  client: { query: (q: string, p?: unknown[]) => Promise<unknown> },
  payload: {
    userId: string;
    endpoint: string;
    p256dh: string;
    auth: string;
    userAgent?: string | null;
  }
) {
  const { userId, endpoint, p256dh, auth, userAgent } = payload;
  await client.query(
    `INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (endpoint) DO UPDATE SET
       user_id = EXCLUDED.user_id,
       p256dh = EXCLUDED.p256dh,
       auth = EXCLUDED.auth,
       user_agent = EXCLUDED.user_agent`,
    [userId, endpoint, p256dh, auth, userAgent ?? null]
  );
}

export async function getPushSubscriptionsByUser(
  client: { query: (q: string, p?: unknown[]) => Promise<{ rows: PushSubscriptionRow[] }> },
  userId: string
): Promise<PushSubscriptionRow[]> {
  const result = await client.query(
    `SELECT id, user_id, endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1`,
    [userId]
  );
  return (result.rows ?? []) as PushSubscriptionRow[];
}
