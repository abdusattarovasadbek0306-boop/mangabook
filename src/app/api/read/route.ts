import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  getCurrentUser,
  getOrCreateGuestKey,
  getSettingsAsync,
  GUEST_COOKIE,
} from "@/lib/auth";
import { checkAndRecordChapterRead } from "@/lib/quota";
import {
  isSupabaseConfigured,
  getSupabase,
  ensureSupabaseSeeded,
} from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const { seriesSlug, chapterNumber } = await request.json();
    const num = Number(chapterNumber);
    if (!seriesSlug || !Number.isFinite(num)) {
      return NextResponse.json(
        { error: "Noto'g'ri bob ma'lumoti" },
        { status: 400 }
      );
    }

    let series:
      | { id: number; title: string; slug: string; cover_url: string; views?: number }
      | undefined;
    let chapter:
      | {
          id: number;
          series_id: number;
          chapter_number: number;
          title: string;
          views: number;
          created_at: string;
        }
      | undefined;
    let allChapters: { id: number; chapter_number: number; title: string }[] = [];

    if (isSupabaseConfigured()) {
      await ensureSupabaseSeeded();
      const sb = getSupabase();

      const [{ data: sRow }, user, guestInfo, settings] = await Promise.all([
        sb
          .from("series")
          .select("id, title, slug, cover_url, views")
          .eq("slug", String(seriesSlug))
          .maybeSingle(),
        getCurrentUser(),
        getOrCreateGuestKey(),
        getSettingsAsync(),
      ]);

      if (!sRow) {
        return NextResponse.json({ error: "Manhua topilmadi" }, { status: 404 });
      }
      series = {
        id: Number(sRow.id),
        title: String(sRow.title),
        slug: String(sRow.slug),
        cover_url: String(sRow.cover_url),
        views: Number(sRow.views || 0),
      };

      const { data: allCh } = await sb
        .from("chapters")
        .select("id, series_id, chapter_number, title, views, created_at")
        .eq("series_id", series.id)
        .order("chapter_number", { ascending: true });

      const chapterRows = allCh || [];
      allChapters = chapterRows.map((c) => ({
        id: Number(c.id),
        chapter_number: Number(c.chapter_number),
        title: String(c.title || ""),
      }));

      const chRow = chapterRows.find((c) => Number(c.chapter_number) === num);
      if (!chRow) {
        return NextResponse.json({ error: "Bob topilmadi" }, { status: 404 });
      }
      chapter = {
        id: Number(chRow.id),
        series_id: Number(chRow.series_id),
        chapter_number: Number(chRow.chapter_number),
        title: String(chRow.title || ""),
        views: Number(chRow.views || 0),
        created_at: String(chRow.created_at || ""),
      };

      const idx = allChapters.findIndex((c) => c.id === chapter!.id);
      const prevChapter = idx > 0 ? allChapters[idx - 1].chapter_number : null;
      const nextChapter =
        idx >= 0 && idx < allChapters.length - 1
          ? allChapters[idx + 1].chapter_number
          : null;

      const { guestId, isNew } = guestInfo;
      const attachGuestCookie = (res: NextResponse) => {
        if (isNew) {
          res.cookies.set(GUEST_COOKIE, guestId, {
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            maxAge: 60 * 60 * 24 * 365,
          });
        }
        return res;
      };

      const result = await checkAndRecordChapterRead(user, guestId, chapter.id);

      if (!result.allowed) {
        return attachGuestCookie(
          NextResponse.json(
            {
              allowed: false,
              reason: "DAILY_LIMIT_REACHED",
              series,
              chapter: {
                id: chapter.id,
                chapter_number: chapter.chapter_number,
                title: chapter.title,
              },
              allChapters,
              prevChapter,
              nextChapter,
              quota: result.quota,
              proPrice: settings.pro_price || "20 000",
              telegramUsername: settings.telegram_username || "",
              isLoggedIn: Boolean(user),
            },
            { status: 403 }
          )
        );
      }

      const [{ data: pRows }] = await Promise.all([
        sb
          .from("chapter_pages")
          .select("id, page_number, image_url")
          .eq("chapter_id", chapter.id)
          .order("page_number", { ascending: true }),
        sb
          .from("chapters")
          .update({ views: (chapter.views || 0) + 1 })
          .eq("id", chapter.id),
        sb
          .from("series")
          .update({ views: (series.views || 0) + 1 })
          .eq("id", series.id),
      ]);

      const pages = (pRows || []).map((p) => ({
        id: Number(p.id),
        page_number: Number(p.page_number),
        image_url: String(p.image_url),
      }));

      return attachGuestCookie(
        NextResponse.json({
          allowed: true,
          newlyConsumed: result.newlyConsumed,
          series,
          chapter,
          pages,
          allChapters,
          prevChapter,
          nextChapter,
          quota: result.quota,
          proPrice: settings.pro_price || "20 000",
        })
      );
    }

    const db = getDb();
    series = db
      .prepare("SELECT id, title, slug, cover_url FROM series WHERE slug = ?")
      .get(String(seriesSlug)) as typeof series;
    if (!series) {
      return NextResponse.json({ error: "Manhua topilmadi" }, { status: 404 });
    }
    chapter = db
      .prepare(
        "SELECT id, series_id, chapter_number, title, views, created_at FROM chapters WHERE series_id = ? AND chapter_number = ?"
      )
      .get(series.id, num) as typeof chapter;
    if (!chapter) {
      return NextResponse.json({ error: "Bob topilmadi" }, { status: 404 });
    }
    allChapters = db
      .prepare(
        "SELECT id, chapter_number, title FROM chapters WHERE series_id = ? ORDER BY chapter_number ASC"
      )
      .all(series.id) as typeof allChapters;

    const idx = allChapters.findIndex((c) => c.id === chapter!.id);
    const prevChapter = idx > 0 ? allChapters[idx - 1].chapter_number : null;
    const nextChapter =
      idx >= 0 && idx < allChapters.length - 1
        ? allChapters[idx + 1].chapter_number
        : null;

    const user = await getCurrentUser();
    const { guestId, isNew } = await getOrCreateGuestKey();
    const result = await checkAndRecordChapterRead(user, guestId, chapter.id);
    const settings = await getSettingsAsync();

    const attachGuestCookie = (res: NextResponse) => {
      if (isNew) {
        res.cookies.set(GUEST_COOKIE, guestId, {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
        });
      }
      return res;
    };

    if (!result.allowed) {
      return attachGuestCookie(
        NextResponse.json(
          {
            allowed: false,
            reason: "DAILY_LIMIT_REACHED",
            series,
            chapter: {
              id: chapter.id,
              chapter_number: chapter.chapter_number,
              title: chapter.title,
            },
            allChapters,
            prevChapter,
            nextChapter,
            quota: result.quota,
            proPrice: settings.pro_price || "20 000",
            telegramUsername: settings.telegram_username || "",
            isLoggedIn: Boolean(user),
          },
          { status: 403 }
        )
      );
    }

    db.prepare("UPDATE chapters SET views = views + 1 WHERE id = ?").run(
      chapter.id
    );
    db.prepare("UPDATE series SET views = views + 1 WHERE id = ?").run(
      series.id
    );
    const pages = db
      .prepare(
        "SELECT id, page_number, image_url FROM chapter_pages WHERE chapter_id = ? ORDER BY page_number ASC"
      )
      .all(chapter.id) as { id: number; page_number: number; image_url: string }[];

    return attachGuestCookie(
      NextResponse.json({
        allowed: true,
        newlyConsumed: result.newlyConsumed,
        series,
        chapter,
        pages,
        allChapters,
        prevChapter,
        nextChapter,
        quota: result.quota,
        proPrice: settings.pro_price || "20 000",
      })
    );
  } catch (err) {
    console.error("Read API error:", err);
    return NextResponse.json(
      { error: "Bobni yuklashda xatolik" },
      { status: 500 }
    );
  }
}
