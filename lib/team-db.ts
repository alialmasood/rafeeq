/**
 * جدول فريق المستخدم: كل صف = مستخدم (owner) أضاف عضواً (member) لفريقه.
 */

export async function ensureUserTeamTable(client: { query: (q: string) => Promise<unknown> }) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS user_team (
      owner_id   UUID NOT NULL,
      member_id  UUID NOT NULL,
      created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (owner_id, member_id)
    )
  `);
}
