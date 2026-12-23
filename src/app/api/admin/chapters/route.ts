import { NextResponse } from "next/server";
import path from "node:path";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { uploadImageAsset } from "@/lib/storage";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const seriesId = Number(searchParams.get("series_id"));
  if (!Number.isFinite(seriesId)) {
    return NextResponse.json({ chapters: [] });
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data: rows } = await sb
      .from("chapters")
      .select("id, chapter_number, title, views, created_at")
      .eq("series_id", seriesId)
      .order("chapter_number", { ascending: false });
    return NextResponse.json({ chapters: rows || [] });
  }

  const db = getDb();
  const rows = db
    .prepare(
      "SELECT id, chapter_number, title, views, created_at FROM chapters WHERE series_id = ? ORDER BY chapter_number DESC"
    )
    .all(seriesId);
  return NextResponse.json({ chapters: rows });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }

  try {
    const { id } = await request.json();
    const chapterId = Number(id);
    if (!Number.isFinite(chapterId)) {
      return NextResponse.json({ error: "Noto'g'ri bob ID" }, { status: 400 });
    }

    if (isSupabaseConfigured()) {
      const sb = getSupabase();
      await sb.from("chapter_pages").delete().eq("chapter_id", chapterId);
      const { error } = await sb.from("chapters").delete().eq("id", chapterId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    const db = getDb();
    db.prepare("DELETE FROM chapter_pages WHERE chapter_id = ?").run(chapterId);
    db.prepare("DELETE FROM chapters WHERE id = ?").run(chapterId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Delete chapter error:", err);
    return NextResponse.json(
      { error: "Bobni o'chirishda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }

  try {
    const form = await request.formData();
    const existingChapterId = form.get("chapter_id")
      ? Number(form.get("chapter_id"))
      : null;
    const startPage = Math.max(1, Number(form.get("start_page") || 1));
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

    let seriesSlug = "";
    if (isSupabaseConfigured()) {
      const sb = getSupabase();
      const { data: sRow } = await sb
        .from("series")
        .select("id, slug")
        .eq("id", seriesId)
        .maybeSingle();
      if (!sRow) {
        return NextResponse.json({ error: "Manhua topilmadi" }, { status: 404 });
      }
      seriesSlug = String(sRow.slug);

      if (!existingChapterId) {
        const { data: exists } = await sb
          .from("chapters")
          .select("id")
          .eq("series_id", seriesId)
          .eq("chapter_number", chapterNumber)
          .maybeSingle();
        if (exists) {
          return NextResponse.json(
            { error: `${chapterNumber}-bob allaqachon mavjud` },
            { status: 409 }
          );
        }
      }
    } else {
      const db = getDb();
      const sRow = db
        .prepare("SELECT id, slug FROM series WHERE id = ?")
        .get(seriesId) as { id: number; slug: string } | undefined;
      if (!sRow) {
        return NextResponse.json({ error: "Manhua topilmadi" }, { status: 404 });
      }
      seriesSlug = sRow.slug;

      if (!existingChapterId) {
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
      }
    }

    // Upload this batch of chapter pages in parallel (to Cloudflare R2 if configured, else local)
    const folderPrefix = `chapters/${seriesSlug}/ch-${chapterNumber}-${Date.now()}`;
    const uploadedUrls = await Promise.all(
      validFiles.map(async (f, i) => {
        const ext = (path.extname(f.name) || ".webp").replace(
          /[^a-zA-Z0-9.]/g,
          ""
        );
        const pageNum = startPage + i;
        const fileName = `${String(pageNum).padStart(3, "0")}${ext}`;
        const buf = Buffer.from(await f.arrayBuffer());
        const url = await uploadImageAsset(
          `${folderPrefix}/${fileName}`,
          buf,
          f.type || undefined
        );
        return { page_number: pageNum, image_url: url };
      })
    );

    const nowIso = new Date().toISOString();
    let chapterId: number;

    if (isSupabaseConfigured()) {
      const sb = getSupabase();
      if (existingChapterId && Number.isFinite(existingChapterId)) {
        chapterId = existingChapterId;
      } else {
        const { data: chRow, error } = await sb
          .from("chapters")
          .insert({
            series_id: seriesId,
            chapter_number: chapterNumber,
            title,
            created_at: nowIso,
          })
          .select("id")
          .single();
        if (error || !chRow) {
          return NextResponse.json(
            { error: error?.message || "Bob saqlanmadi" },
            { status: 500 }
          );
        }
        chapterId = Number(chRow.id);
      }

      await sb.from("chapter_pages").insert(
        uploadedUrls.map((p) => ({
          chapter_id: chapterId,
          page_number: p.page_number,
          image_url: p.image_url,
        }))
      );
      await sb
        .from("series")
        .update({ updated_at: nowIso })
        .eq("id", seriesId);
    } else {
      const db = getDb();
      if (existingChapterId && Number.isFinite(existingChapterId)) {
        chapterId = existingChapterId;
      } else {
        const chRes = db
          .prepare(
            "INSERT INTO chapters (series_id, chapter_number, title, created_at) VALUES (?, ?, ?, ?)"
          )
          .run(seriesId, chapterNumber, title, nowIso);
        chapterId = Number(chRes.lastInsertRowid);
      }

      const insertPage = db.prepare(
        "INSERT INTO chapter_pages (chapter_id, page_number, image_url) VALUES (?, ?, ?)"
      );
      for (const p of uploadedUrls) {
        insertPage.run(chapterId, p.page_number, p.image_url);
      }
      db.prepare("UPDATE series SET updated_at = ? WHERE id = ?").run(
        nowIso,
        seriesId
      );
    }

    return NextResponse.json({
      ok: true,
      chapterId,
      pagesCount: uploadedUrls.length,
    });
  } catch (err) {
    console.error("Upload chapter error:", err);
    return NextResponse.json(
      { error: "Bob yuklashda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}
