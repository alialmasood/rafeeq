/**
 * تشغيل migration لجدول push_subscriptions
 * يقرأ DATABASE_URL من .env.local
 */
const fs = require("fs");
const path = require("path");

// تحميل .env.local
const envPath = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf8");
  content.split("\n").forEach((line) => {
    const match = line.match(/^([^#=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      let val = match[2].trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  });
}

const { Pool } = require("pg");
const sqlPath = path.join(__dirname, "..", "prisma", "migrations", "003_push_subscriptions.sql");
const sql = fs.readFileSync(sqlPath, "utf8");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

pool
  .query(sql)
  .then(() => {
    console.log("✓ تم إنشاء جدول push_subscriptions");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
