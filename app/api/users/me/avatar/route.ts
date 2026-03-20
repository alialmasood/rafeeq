import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { dbPool } from "@/lib/db";

const UPLOAD_DIR = "public/uploads/avatars";
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

function getCurrentUserId(request: Request): string | null {
  return request.headers.get("X-User-Id")?.trim() || null;
}

/** POST: رفع الصورة الشخصية وتحديث الحساب */
export async function POST(request: Request) {
  try {
    const userId = getCurrentUserId(request);
    if (!userId) {
      return NextResponse.json({ ok: false, error: "غير مصرح" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("avatar") as File | null;
    if (!file?.name || file.size === 0) {
      return NextResponse.json({ ok: false, error: "لم يُرفع أي ملف" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { ok: false, error: "حجم الصورة يتجاوز 2 ميجابايت" },
        { status: 400 }
      );
    }

    const type = (file.type || "").toLowerCase();
    if (!ALLOWED_TYPES.includes(type)) {
      return NextResponse.json(
        { ok: false, error: "نوع الصورة غير مدعوم (jpeg, png, gif, webp فقط)" },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name) || ".jpg";
    const fileName = `avatar-${userId.replace(/-/g, "")}-${Date.now()}${ext}`;
    const projectRoot = process.cwd();
    const uploadDir = path.join(projectRoot, UPLOAD_DIR);
    await mkdir(uploadDir, { recursive: true });
    const filePath = path.join(uploadDir, fileName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filePath, buffer);

    const avatarUrl = `/uploads/avatars/${fileName}`;

    const client = await dbPool.connect();
    try {
      try {
        await client.query(
          `UPDATE users SET avatar_url = $1, updated_at = NOW() WHERE id = $2`,
          [avatarUrl, userId]
        );
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("avatar_url") && (msg.includes("does not exist") || msg.includes("42703"))) {
          await client.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500)`);
          await client.query(
            `UPDATE users SET avatar_url = $1, updated_at = NOW() WHERE id = $2`,
            [avatarUrl, userId]
          );
        } else {
          throw err;
        }
      }
    } finally {
      client.release();
    }

    return NextResponse.json({ ok: true, avatarUrl });
  } catch (e) {
    console.error("POST /api/users/me/avatar", e);
    return NextResponse.json(
      { ok: false, error: "فشل رفع الصورة" },
      { status: 500 }
    );
  }
}
