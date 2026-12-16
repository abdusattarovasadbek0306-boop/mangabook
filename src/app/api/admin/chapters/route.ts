import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }

  try {
    const form = await request.formData();
    const seriesId = Number(form.get("series_id"));
    const chapterNumber = Number(form.get("chapter_number"));
    const title = String(form.get("title") || "").trim();
    const files = form.getAll("pages") as File[];

    if (!Number.isFinite(seriesId) || !Number.isFinite(chapterNumber)) {
      return NextResponse.json(
        { error: "Manhua va bob raqamini to'g'ri kiriting" },
        { status: 400 }
      );
    }

    const db = getDb();
    const series = db
      .prepare("SELECT id, slug FROM series WHERE id = ?")
      .get(seriesId) as { id: number; slug: string } | undefined;
    if (!series) {
      return NextResponse.json({ error: "Manhua topilmadi" }, { status: 404 });
    }

    const validFiles = files
      .filter((f) => f && typeof f.arrayBuffer === "function" && f.size > 0)
      .sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { numeric: true })
      );

    if (validFiles.length === 0) {
      return NextResponse.json(
        { error: "Kamida 1 ta bob sahifasi rasmini yuklang" },
        { status: 400 }
      );
    }

    const exists = db
      .prepare(
        "SELECT id FROM chapters WHERE series_id = ? AND chapter_number = ?"
      )
      .get(seriesId, chapterNumber);
    if (exists) {
      return NextResponse.json(
        { error: `${chapterNumber}-bob allaqachon mavjud` },
        { status: 409 }
      );
    }

    const nowIso = new Date().toISOString();
    const chRes = db
      .prepare(
        "INSERT INTO chapters (series_id, chapter_number, title, created_at) VALUES (?, ?, ?, ?)"
      )
      .run(seriesId, chapterNumber, title, nowIso);
    const chapterId = Number(chRes.lastInsertRowid);

    const relFolder = path.join(
      "uploads",
      "chapters",
      series.slug,
      `ch-${chapterNumber}-${Date.now()}`
    );
    const absFolder = path.join(process.cwd(), "public", relFolder);
    fs.mkdirSync(absFolder, { recursive: true });

    const insertPage = db.prepare(
      "INSERT INTO chapter_pages (chapter_id, page_number, image_url) VALUES (?, ?, ?)"
    );

    for (let i = 0; i < validFiles.length; i++) {
      const f = validFiles[i];
      const ext = (path.extname(f.name) || ".jpg").replace(/[^a-zA-Z0-9.]/g, "");
      const fileName = `${String(i + 1).padStart(3, "0")}${ext}`;
      const buf = Buffer.from(await f.arrayBuffer());
      fs.writeFileSync(path.join(absFolder, fileName), buf);
      const urlPath = "/" + path.join(relFolder, fileName).replace(/\\/g, "/");
      insertPage.run(chapterId, i + 1, urlPath);
    }

    db.prepare("UPDATE series SET updated_at = ? WHERE id = ?").run(
      nowIso,
      seriesId
    );

    return NextResponse.json({
      ok: true,
      chapterId,
      pagesCount: validFiles.length,
    });
  } catch (err) {
    console.error("Upload chapter error:", err);
    return NextResponse.json(
      { error: "Bob yuklashda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}
