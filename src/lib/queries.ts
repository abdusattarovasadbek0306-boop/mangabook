import { getDb } from "./db";
import {
  isSupabaseConfigured,
  getSupabase,
  ensureSupabaseSeeded,
} from "./supabase";
import type { GenreItem, SeriesCardItem, ChapterItem } from "./types";
export type { GenreItem, SeriesCardItem, ChapterItem };
export { formatUzbekRelativeTime } from "./types";

export async function getAllGenres(): Promise<GenreItem[]> {
  if (isSupabaseConfigured()) {
    await ensureSupabaseSeeded();
    const sb = getSupabase();
    const [{ data: genres }, { data: links }] = await Promise.all([
      sb.from("genres").select("id, name, slug").order("name", { ascending: true }),
      sb.from("series_genres").select("genre_id"),
    ]);
    const counts = new Map<number, number>();
    for (const l of links || []) {
      const gid = Number(l.genre_id);
      counts.set(gid, (counts.get(gid) || 0) + 1);
    }
    return (genres || []).map((g) => ({
      id: Number(g.id),
      name: String(g.name),
      slug: String(g.slug),
      count: counts.get(Number(g.id)) || 0,
    }));
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT g.id, g.name, g.slug, COUNT(sg.series_id) as count
       FROM genres g
       LEFT JOIN series_genres sg ON sg.genre_id = g.id
       GROUP BY g.id
       ORDER BY g.name ASC`
    )
    .all() as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    slug: String(r.slug),
    count: Number(r.count || 0),
  }));
}

export async function getGenreBySlug(slug: string): Promise<GenreItem | null> {
  if (isSupabaseConfigured()) {
    await ensureSupabaseSeeded();
    const sb = getSupabase();
    const { data } = await sb
      .from("genres")
      .select("id, name, slug")
      .eq("slug", slug)
      .maybeSingle();
    if (!data) return null;
    return {
      id: Number(data.id),
      name: String(data.name),
      slug: String(data.slug),
    };
  }

  const db = getDb();
  const r = db
    .prepare("SELECT id, name, slug FROM genres WHERE slug = ?")
    .get(slug) as Record<string, unknown> | undefined;
  if (!r) return null;
  return { id: Number(r.id), name: String(r.name), slug: String(r.slug) };
}

function attachSeriesMetaSqlite(rows: Record<string, unknown>[]): SeriesCardItem[] {
  if (rows.length === 0) return [];
  const db = getDb();
  const genreStmt = db.prepare(
    `SELECT g.id, g.name, g.slug
     FROM genres g
     JOIN series_genres sg ON sg.genre_id = g.id
     WHERE sg.series_id = ?
     ORDER BY g.name ASC`
  );
  const chapStmt = db.prepare(
    `SELECT COUNT(*) as chapter_count, MAX(chapter_number) as latest_chapter, MAX(created_at) as latest_chapter_at
     FROM chapters WHERE series_id = ?`
  );

  return rows.map((r) => {
    const id = Number(r.id);
    const rawGenres = genreStmt.all(id) as Record<string, unknown>[];
    const genres: GenreItem[] = rawGenres.map((g) => ({
      id: Number(g.id),
      name: String(g.name),
      slug: String(g.slug),
    }));
    const chapInfo = chapStmt.get(id) as {
      chapter_count: number;
      latest_chapter: number | null;
      latest_chapter_at: string | null;
    };
    return {
      id,
      title: String(r.title),
      alt_title: String(r.alt_title || ""),
      slug: String(r.slug),
      description: String(r.description || ""),
      cover_url: String(r.cover_url),
      type: String(r.type),
      status: String(r.status),
      author: String(r.author || ""),
      release_year: Number(r.release_year || 2025),
      rating: Number(r.rating || 9.0),
      views: Number(r.views || 0),
      is_featured: Number(r.is_featured || 0),
      updated_at: String(r.updated_at || ""),
      chapter_count: Number(chapInfo?.chapter_count || 0),
      latest_chapter: chapInfo?.latest_chapter ?? null,
      latest_chapter_at: chapInfo?.latest_chapter_at ?? null,
      genres,
    };
  });
}

async function attachSeriesMetaSupabase(
  rows: Record<string, unknown>[]
): Promise<SeriesCardItem[]> {
  if (rows.length === 0) return [];
  const sb = getSupabase();
  const ids = rows.map((r) => Number(r.id));

  const [{ data: sgRows }, { data: allGenres }, { data: chapRows }] =
    await Promise.all([
      sb.from("series_genres").select("series_id, genre_id").in("series_id", ids),
      sb.from("genres").select("id, name, slug"),
      sb
        .from("chapters")
        .select("series_id, chapter_number, created_at")
        .in("series_id", ids),
    ]);

  const genreById = new Map<number, GenreItem>();
  for (const g of allGenres || []) {
    genreById.set(Number(g.id), {
      id: Number(g.id),
      name: String(g.name),
      slug: String(g.slug),
    });
  }

  const genresBySeries = new Map<number, GenreItem[]>();
  for (const sg of sgRows || []) {
    const sid = Number(sg.series_id);
    const g = genreById.get(Number(sg.genre_id));
    if (g) {
      const list = genresBySeries.get(sid) || [];
      list.push(g);
      genresBySeries.set(sid, list);
    }
  }

  const chapStats = new Map<
    number,
    { count: number; latest: number | null; latestAt: string | null }
  >();
  for (const c of chapRows || []) {
    const sid = Number(c.series_id);
    const num = Number(c.chapter_number);
    const at = String(c.created_at || "");
    const prev = chapStats.get(sid) || { count: 0, latest: null, latestAt: null };
    prev.count += 1;
    if (prev.latest === null || num > prev.latest) prev.latest = num;
    if (!prev.latestAt || at > prev.latestAt) prev.latestAt = at;
    chapStats.set(sid, prev);
  }

  return rows.map((r) => {
    const id = Number(r.id);
    const st = chapStats.get(id);
    return {
      id,
      title: String(r.title),
      alt_title: String(r.alt_title || ""),
      slug: String(r.slug),
      description: String(r.description || ""),
      cover_url: String(r.cover_url),
      type: String(r.type),
      status: String(r.status),
      author: String(r.author || ""),
      release_year: Number(r.release_year || 2026),
      rating: Number(r.rating || 9.0),
      views: Number(r.views || 0),
      is_featured: r.is_featured ? 1 : 0,
      updated_at: String(r.updated_at || ""),
      chapter_count: st?.count || 0,
      latest_chapter: st?.latest ?? null,
      latest_chapter_at: st?.latestAt ?? null,
      genres: (genresBySeries.get(id) || []).sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    };
  });
}

export async function querySeries(options?: {
  genreSlug?: string;
  search?: string;
  type?: string;
  status?: string;
  sort?: "updated" | "popular" | "rating" | "new";
  featuredOnly?: boolean;
  limit?: number;
}): Promise<SeriesCardItem[]> {
  if (isSupabaseConfigured()) {
    await ensureSupabaseSeeded();
    const sb = getSupabase();

    let allowedIds: number[] | null = null;
    if (options?.genreSlug) {
      const g = await getGenreBySlug(options.genreSlug);
      if (!g) return [];
      const { data: sg } = await sb
        .from("series_genres")
        .select("series_id")
        .eq("genre_id", g.id);
      allowedIds = (sg || []).map((x) => Number(x.series_id));
      if (allowedIds.length === 0) return [];
    }

    let q = sb.from("series").select("*");
    if (allowedIds) q = q.in("id", allowedIds);
    if (options?.type && options.type !== "all") q = q.eq("type", options.type);
    if (options?.status && options.status !== "all")
      q = q.eq("status", options.status);
    if (options?.featuredOnly) q = q.eq("is_featured", true);
    if (options?.search && options.search.trim()) {
      const term = options.search.trim().replace(/,/g, "");
      q = q.or(`title.ilike.%${term}%,alt_title.ilike.%${term}%`);
    }

    if (options?.sort === "popular") q = q.order("views", { ascending: false });
    else if (options?.sort === "rating")
      q = q.order("rating", { ascending: false }).order("views", { ascending: false });
    else if (options?.sort === "new")
      q = q.order("created_at", { ascending: false });
    else q = q.order("updated_at", { ascending: false });

    if (options?.limit) q = q.limit(options.limit);

    const { data } = await q;
    return attachSeriesMetaSupabase((data || []) as Record<string, unknown>[]);
  }

  const db = getDb();
  const where: string[] = [];
  const params: (string | number)[] = [];
  let join = "";

  if (options?.genreSlug) {
    join +=
      " JOIN series_genres sg ON sg.series_id = s.id JOIN genres g ON g.id = sg.genre_id";
    where.push("g.slug = ?");
    params.push(options.genreSlug);
  }
  if (options?.search && options.search.trim()) {
    where.push("(LOWER(s.title) LIKE ? OR LOWER(s.alt_title) LIKE ?)");
    const q = `%${options.search.trim().toLowerCase()}%`;
    params.push(q, q);
  }
  if (options?.type && options.type !== "all") {
    where.push("s.type = ?");
    params.push(options.type);
  }
  if (options?.status && options.status !== "all") {
    where.push("s.status = ?");
    params.push(options.status);
  }
  if (options?.featuredOnly) {
    where.push("s.is_featured = 1");
  }

  let orderBy = "s.updated_at DESC";
  if (options?.sort === "popular") orderBy = "s.views DESC";
  else if (options?.sort === "rating") orderBy = "s.rating DESC, s.views DESC";
  else if (options?.sort === "new") orderBy = "s.created_at DESC";

  const limitSql = options?.limit ? ` LIMIT ${Number(options.limit)}` : "";
  const whereSql = where.length ? ` WHERE ${where.join(" AND ")}` : "";

  const rows = db
    .prepare(
      `SELECT DISTINCT s.* FROM series s${join}${whereSql} ORDER BY ${orderBy}${limitSql}`
    )
    .all(...params) as Record<string, unknown>[];

  return attachSeriesMetaSqlite(rows);
}

export async function getSeriesBySlug(slug: string): Promise<{
  series: SeriesCardItem;
  chapters: ChapterItem[];
  comments: {
    id: number;
    content: string;
    created_at: string;
    user_name: string;
    user_is_pro: boolean;
    user_role: string;
  }[];
} | null> {
  if (isSupabaseConfigured()) {
    await ensureSupabaseSeeded();
    const sb = getSupabase();
    const { data: row } = await sb
      .from("series")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (!row) return null;

    const [series] = await attachSeriesMetaSupabase([
      row as Record<string, unknown>,
    ]);

    const [{ data: chRows }, { data: commentRows }] = await Promise.all([
      sb
        .from("chapters")
        .select("id, series_id, chapter_number, title, views, created_at")
        .eq("series_id", series.id)
        .order("chapter_number", { ascending: false }),
      sb
        .from("comments")
        .select("id, content, created_at, user_id")
        .eq("series_id", series.id)
        .is("chapter_id", null)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const userIds = Array.from(
      new Set((commentRows || []).map((c) => Number(c.user_id)))
    );
    const userMap = new Map<
      number,
      { name: string; role: string; pro_until: string | null }
    >();
    if (userIds.length) {
      const { data: users } = await sb
        .from("users")
        .select("id, name, role, pro_until")
        .in("id", userIds);
      for (const u of users || []) {
        userMap.set(Number(u.id), {
          name: String(u.name),
          role: String(u.role),
          pro_until: u.pro_until ?? null,
        });
      }
    }

    const chapters: ChapterItem[] = (chRows || []).map((ch) => ({
      id: Number(ch.id),
      series_id: Number(ch.series_id),
      chapter_number: Number(ch.chapter_number),
      title: String(ch.title || ""),
      views: Number(ch.views || 0),
      created_at: String(ch.created_at || ""),
    }));

    const comments = (commentRows || []).map((c) => {
      const u = userMap.get(Number(c.user_id));
      return {
        id: Number(c.id),
        content: String(c.content),
        created_at: String(c.created_at),
        user_name: u?.name || "Foydalanuvchi",
        user_role: u?.role || "user",
        user_is_pro:
          u?.role === "admin" ||
          Boolean(u?.pro_until && new Date(u.pro_until).getTime() > Date.now()),
      };
    });

    return { series, chapters, comments };
  }

  const db = getDb();
  const row = db
    .prepare("SELECT * FROM series WHERE slug = ?")
    .get(slug) as Record<string, unknown> | undefined;
  if (!row) return null;

  const [series] = attachSeriesMetaSqlite([row]);
  const rawChapters = db
    .prepare(
      "SELECT id, series_id, chapter_number, title, views, created_at FROM chapters WHERE series_id = ? ORDER BY chapter_number DESC"
    )
    .all(series.id) as Record<string, unknown>[];
  const chapters: ChapterItem[] = rawChapters.map((ch) => ({
    id: Number(ch.id),
    series_id: Number(ch.series_id),
    chapter_number: Number(ch.chapter_number),
    title: String(ch.title || ""),
    views: Number(ch.views || 0),
    created_at: String(ch.created_at || ""),
  }));

  const commentRows = db
    .prepare(
      `SELECT c.id, c.content, c.created_at, u.name as user_name, u.pro_until, u.role as user_role
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.series_id = ? AND c.chapter_id IS NULL
       ORDER BY c.created_at DESC
       LIMIT 50`
    )
    .all(series.id) as {
    id: number;
    content: string;
    created_at: string;
    user_name: string;
    pro_until: string | null;
    user_role: string;
  }[];

  const comments = commentRows.map((c) => ({
    id: Number(c.id),
    content: String(c.content),
    created_at: String(c.created_at),
    user_name: String(c.user_name),
    user_role: String(c.user_role),
    user_is_pro:
      c.user_role === "admin" ||
      Boolean(c.pro_until && new Date(c.pro_until).getTime() > Date.now()),
  }));

  return { series, chapters, comments };
}

export async function getUserBookmarks(userId: number): Promise<SeriesCardItem[]> {
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data: bm } = await sb
      .from("bookmarks")
      .select("series_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    const ids = (bm || []).map((b) => Number(b.series_id));
    if (ids.length === 0) return [];
    const { data: rows } = await sb.from("series").select("*").in("id", ids);
    return attachSeriesMetaSupabase((rows || []) as Record<string, unknown>[]);
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT s.* FROM series s
       JOIN bookmarks b ON b.series_id = s.id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`
    )
    .all(userId) as Record<string, unknown>[];
  return attachSeriesMetaSqlite(rows);
}

export async function isBookmarked(
  userId: number,
  seriesId: number
): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data } = await sb
      .from("bookmarks")
      .select("series_id")
      .eq("user_id", userId)
      .eq("series_id", seriesId)
      .maybeSingle();
    return Boolean(data);
  }
  const db = getDb();
  const row = db
    .prepare("SELECT 1 FROM bookmarks WHERE user_id = ? AND series_id = ?")
    .get(userId, seriesId);
  return Boolean(row);
}
