import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";

const UPLOAD_DIR = "public/uploads";
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const ALLOWED_DOC_TYPES = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "text/csv"];

const ALLOWED_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOC_TYPES];

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
}

/** POST: رفع ملفات (صور وملفات) — يُرجع مصفوفة مسارات للوصول للملفات */
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files") as File[];
    if (!files?.length) {
      return NextResponse.json({ ok: false, error: "لم يُرفع أي ملف" }, { status: 400 });
    }

    const projectRoot = process.cwd();
    const uploadDir = path.join(projectRoot, UPLOAD_DIR);
    await mkdir(uploadDir, { recursive: true });

    const urls: string[] = [];
    for (const file of files) {
      if (!file?.name || file.size === 0) continue;
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { ok: false, error: `الملف ${file.name} يتجاوز الحجم المسموح (10 ميجا)` },
          { status: 400 }
        );
      }
      const type = (file.type || "").toLowerCase();
      if (type && !ALLOWED_TYPES.includes(type)) {
        return NextResponse.json(
          { ok: false, error: `نوع الملف غير مدعوم: ${file.name}` },
          { status: 400 }
        );
      }
      const ext = path.extname(file.name) || (type.startsWith("image/") ? ".jpg" : "");
      const base = sanitizeFileName(path.basename(file.name, path.extname(file.name)));
      const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
      const fileName = base ? `${base}-${unique}` : unique;
      const filePath = path.join(uploadDir, fileName);
      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(filePath, buffer);
      urls.push(`/uploads/${fileName}`);
    }

    return NextResponse.json({ ok: true, urls });
  } catch (e) {
    console.error("POST /api/upload", e);
    return NextResponse.json({ ok: false, error: "فشل رفع الملفات" }, { status: 500 });
  }
}
