import { NextResponse } from "next/server";
import path from "node:path";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { querySeries } from "@/lib/queries";
import { uploadImageAsset } from "@/lib/storage";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’`ʻ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Ruxsat yo'q" }, { status: 403 });
  }
  return NextResponse.json({ series: await querySeries({ sort: "updated" }) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }

  try {
    const form = await request.formData();
    const title = String(form.get("title") || "").trim();
    const altTitle = String(form.get("alt_title") || "").trim();
    const description = String(form.get("description") || "").trim();
    const type = String(form.get("type") || "Manhua");
    const status = String(form.get("status") || "Davom etmoqda");
    const author = String(form.get("author") || "MANGABOOK").trim();
    const releaseYear = Number(form.get("release_year") || 2026);
    const rawRating = Number(form.get("rating"));
    const rating = Number.isFinite(rawRating)
      ? Math.max(0, Math.min(10, Math.round(rawRating * 10) / 10))
      : 9.0;
    const isFeatured = form.get("is_featured") === "true";
    const genreIdsRaw = form.getAll("genre_ids");
    const coverFile = form.get("cover") as File | null;
    const coverUrlInput = String(form.get("cover_url") || "").trim();

    if (title.length < 2) {
      return NextResponse.json(
        { error: "Manhua nomini kiriting" },
        { status: 400 }
      );
    }

    let slug = slugify(title) || `manhua-${Date.now()}`;
    if (isSupabaseConfigured()) {
      const sb = getSupabase();
      const { data: exists } = await sb
        .from("series")
        .select("id")
        .eq("slug", slug)
        .maybeSingle();
      if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;
    } else {
      const db = getDb();
      const exists = db.prepare("SELECT id FROM series WHERE slug = ?").get(slug);
      if (exists) slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    let coverUrl = coverUrlInput || "/covers/omadli-sehrgar.svg";
    if (coverFile && coverFile.size > 0) {
      const ext = (path.extname(coverFile.name) || ".jpg").replace(
        /[^a-zA-Z0-9.]/g,
        ""
      );
      const buffer = Buffer.from(await coverFile.arrayBuffer());
      coverUrl = await uploadImageAsset(
        `covers/${slug}-${Date.now()}${ext}`,
        buffer,
        coverFile.type || undefined
      );
    }

    const nowIso = new Date().toISOString();
    let seriesId: number;

    if (isSupabaseConfigured()) {
      const sb = getSupabase();
      const { data: created, error } = await sb
        .from("series")
        .insert({
          title,
          alt_title: altTitle,
          slug,
          description:
            description ||
            `${title} — MANGABOOK platformasida o'zbek tilida o'qing.`,
          cover_url: coverUrl,
          type,
          status,
          author,
          release_year: Number.isFinite(releaseYear) ? releaseYear : 2026,
          rating,
          is_featured: isFeatured,
          updated_at: nowIso,
        })
        .select("id")
        .single();
      if (error || !created) {
        return NextResponse.json(
          { error: error?.message || "Manhua qo'shilmadi" },
          { status: 500 }
        );
      }
      seriesId = Number(created.id);

      const sgRows = genreIdsRaw
        .map((g) => Number(g))
        .filter((n) => Number.isFinite(n) && n > 0)
        .map((genre_id) => ({ series_id: seriesId, genre_id }));
      if (sgRows.length) {
        await sb.from("series_genres").insert(sgRows);
      }
    } else {
      const db = getDb();
      const res = db
        .prepare(
          `INSERT INTO series (title, alt_title, slug, description, cover_url, type, status, author, release_year, rating, is_featured, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          title,
          altTitle,
          slug,
          description ||
            `${title} — MANGABOOK platformasida o'zbek tilida o'qing.`,
          coverUrl,
          type,
          status,
          author,
          Number.isFinite(releaseYear) ? releaseYear : 2026,
          rating,
          isFeatured ? 1 : 0,
          nowIso
        );
      seriesId = Number(res.lastInsertRowid);

      const insertGenre = db.prepare(
        "INSERT OR IGNORE INTO series_genres (series_id, genre_id) VALUES (?, ?)"
      );
      for (const gId of genreIdsRaw) {
        const n = Number(gId);
        if (Number.isFinite(n) && n > 0) insertGenre.run(seriesId, n);
      }
    }

    return NextResponse.json({ ok: true, id: seriesId, slug });
  } catch (err) {
    console.error("Create series error:", err);
    return NextResponse.json(
      { error: "Manhua qo'shishda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }
  const body = await request.json();
  const id = Number(body.id);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Noto'g'ri ID" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (body.rating !== undefined) {
    const r = Number(body.rating);
    if (!Number.isFinite(r) || r < 0 || r > 10) {
      return NextResponse.json(
        { error: "Reyting 0 dan 10 gacha bo'lishi kerak" },
        { status: 400 }
      );
    }
    updates.rating = Math.round(r * 10) / 10;
  }
  if (body.status !== undefined) updates.status = String(body.status);
  if (body.is_featured !== undefined) updates.is_featured = Boolean(body.is_featured);

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    if (Object.keys(updates).length > 0) {
      await sb.from("series").update(updates).eq("id", id);
    }
    return NextResponse.json({ ok: true });
  }

  const db = getDb();
  if (updates.rating !== undefined) {
    db.prepare("UPDATE series SET rating = ? WHERE id = ?").run(
      Number(updates.rating),
      id
    );
  }
  if (updates.status !== undefined) {
    db.prepare("UPDATE series SET status = ? WHERE id = ?").run(
      String(updates.status),
      id
    );
  }
  if (updates.is_featured !== undefined) {
    db.prepare("UPDATE series SET is_featured = ? WHERE id = ?").run(
      updates.is_featured ? 1 : 0,
      id
    );
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }
  const { id } = await request.json();
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    await sb.from("series").delete().eq("id", Number(id));
    return NextResponse.json({ ok: true });
  }
  const db = getDb();
  db.prepare("DELETE FROM series WHERE id = ?").run(Number(id));
  return NextResponse.json({ ok: true });
}
