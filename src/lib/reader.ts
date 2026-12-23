import { getDb } from "@/lib/db";
import {
  getCurrentUser,
  getOrCreateGuestKey,
  getSettingsAsync,
} from "@/lib/auth";
import { checkAndRecordChapterRead, type QuotaStatus } from "@/lib/quota";
import {
  isSupabaseConfigured,
  getSupabase,
  ensureSupabaseSeeded,
} from "@/lib/supabase";

export interface ReadResponseData {
  allowed: boolean;
  reason?: string;
  newlyConsumed?: boolean;
  series?: { id: number; title: string; slug: string; cover_url: string; views?: number };
  chapter?: { id: number; chapter_number: number; title: string };
  pages?: { id: number; page_number: number; image_url: string }[];
  allChapters?: { id: number; chapter_number: number; title: string }[];
  prevChapter?: number | null;
  nextChapter?: number | null;
  quota?: QuotaStatus;
  proPrice?: string;
  telegramUsername?: string;
  isLoggedIn?: boolean;
  error?: string;
}

export interface LoadChapterResult {
  status: number;
  data: ReadResponseData;
  guestId?: string;
  isNewGuest?: boolean;
}

export async function loadChapterForReader(
  seriesSlug: string,
  chapterNumber: number
): Promise<LoadChapterResult> {
  const num = Number(chapterNumber);
  if (!seriesSlug || !Number.isFinite(num)) {
    return {
      status: 400,
      data: { allowed: false, error: "Noto'g'ri bob ma'lumoti" },
    };
  }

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
      return {
        status: 404,
        data: { allowed: false, error: "Manhua topilmadi" },
      };
    }

    const series = {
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
    const allChapters = chapterRows.map((c) => ({
      id: Number(c.id),
      chapter_number: Number(c.chapter_number),
      title: String(c.title || ""),
    }));

    const chRow = chapterRows.find((c) => Number(c.chapter_number) === num);
    if (!chRow) {
      return {
        status: 404,
        data: { allowed: false, error: "Bob topilmadi" },
      };
    }

    const chapter = {
      id: Number(chRow.id),
      series_id: Number(chRow.series_id),
      chapter_number: Number(chRow.chapter_number),
      title: String(chRow.title || ""),
      views: Number(chRow.views || 0),
      created_at: String(chRow.created_at || ""),
    };

    const idx = allChapters.findIndex((c) => c.id === chapter.id);
    const prevChapter = idx > 0 ? allChapters[idx - 1].chapter_number : null;
    const nextChapter =
      idx >= 0 && idx < allChapters.length - 1
        ? allChapters[idx + 1].chapter_number
        : null;

    const dailyLimit = parseInt(settings.daily_free_limit || "7", 10) || 7;
    const result = await checkAndRecordChapterRead(
      user,
      guestInfo.guestId,
      chapter.id,
      dailyLimit
    );

    if (!result.allowed) {
      return {
        status: 403,
        guestId: guestInfo.guestId,
        isNewGuest: guestInfo.isNew,
        data: {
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
      };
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

    return {
      status: 200,
      guestId: guestInfo.guestId,
      isNewGuest: guestInfo.isNew,
      data: {
        allowed: true,
        newlyConsumed: result.newlyConsumed,
        series,
        chapter: {
          id: chapter.id,
          chapter_number: chapter.chapter_number,
          title: chapter.title,
        },
        pages,
        allChapters,
        prevChapter,
        nextChapter,
        quota: result.quota,
        proPrice: settings.pro_price || "20 000",
      },
    };
  }

  // Local SQLite fallback
  const db = getDb();
  const series = db
    .prepare("SELECT id, title, slug, cover_url FROM series WHERE slug = ?")
    .get(String(seriesSlug)) as
    | { id: number; title: string; slug: string; cover_url: string }
    | undefined;
  if (!series) {
    return {
      status: 404,
      data: { allowed: false, error: "Manhua topilmadi" },
    };
  }
  const chapter = db
    .prepare(
      "SELECT id, series_id, chapter_number, title, views, created_at FROM chapters WHERE series_id = ? AND chapter_number = ?"
    )
    .get(series.id, num) as
    | {
        id: number;
        series_id: number;
        chapter_number: number;
        title: string;
        views: number;
        created_at: string;
      }
    | undefined;
  if (!chapter) {
    return {
      status: 404,
      data: { allowed: false, error: "Bob topilmadi" },
    };
  }
  const allChapters = db
    .prepare(
      "SELECT id, chapter_number, title FROM chapters WHERE series_id = ? ORDER BY chapter_number ASC"
    )
    .all(series.id) as { id: number; chapter_number: number; title: string }[];

  const idx = allChapters.findIndex((c) => c.id === chapter.id);
  const prevChapter = idx > 0 ? allChapters[idx - 1].chapter_number : null;
  const nextChapter =
    idx >= 0 && idx < allChapters.length - 1
      ? allChapters[idx + 1].chapter_number
      : null;

  const [user, guestInfo, settings] = await Promise.all([
    getCurrentUser(),
    getOrCreateGuestKey(),
    getSettingsAsync(),
  ]);
  const dailyLimit = parseInt(settings.daily_free_limit || "7", 10) || 7;
  const result = await checkAndRecordChapterRead(
    user,
    guestInfo.guestId,
    chapter.id,
    dailyLimit
  );

  if (!result.allowed) {
    return {
      status: 403,
      guestId: guestInfo.guestId,
      isNewGuest: guestInfo.isNew,
      data: {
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
    };
  }

  db.prepare("UPDATE chapters SET views = views + 1 WHERE id = ?").run(
    chapter.id
  );
  db.prepare("UPDATE series SET views = views + 1 WHERE id = ?").run(series.id);
  const pages = db
    .prepare(
      "SELECT id, page_number, image_url FROM chapter_pages WHERE chapter_id = ? ORDER BY page_number ASC"
    )
    .all(chapter.id) as { id: number; page_number: number; image_url: string }[];

  return {
    status: 200,
    guestId: guestInfo.guestId,
    isNewGuest: guestInfo.isNew,
    data: {
      allowed: true,
      newlyConsumed: result.newlyConsumed,
      series,
      chapter: {
        id: chapter.id,
        chapter_number: chapter.chapter_number,
        title: chapter.title,
      },
      pages,
      allChapters,
      prevChapter,
      nextChapter,
      quota: result.quota,
      proPrice: settings.pro_price || "20 000",
    },
  };
}
