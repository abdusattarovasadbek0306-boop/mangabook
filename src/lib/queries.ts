import { getDb } from "./db";
import type { GenreItem, SeriesCardItem, ChapterItem } from "./types";
export type { GenreItem, SeriesCardItem, ChapterItem };
export { formatUzbekRelativeTime } from "./types";

export function getAllGenres(): GenreItem[] {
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

export function getGenreBySlug(slug: string): GenreItem | null {
  const db = getDb();
  const r = db
    .prepare("SELECT id, name, slug FROM genres WHERE slug = ?")
    .get(slug) as Record<string, unknown> | undefined;
  if (!r) return null;
  return { id: Number(r.id), name: String(r.name), slug: String(r.slug) };
}

function attachSeriesMeta(rows: Record<string, unknown>[]): SeriesCardItem[] {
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
      rating: Number(r.rating || 4.8),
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

export function querySeries(options?: {
  genreSlug?: string;
  search?: string;
  type?: string;
  status?: string;
  sort?: "updated" | "popular" | "rating" | "new";
  featuredOnly?: boolean;
  limit?: number;
}): SeriesCardItem[] {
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

  return attachSeriesMeta(rows);
}

export function getSeriesBySlug(slug: string): {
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
} | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM series WHERE slug = ?")
    .get(slug) as Record<string, unknown> | undefined;
  if (!row) return null;

  const [series] = attachSeriesMeta([row]);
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
    id: c.id,
    content: c.content,
    created_at: c.created_at,
    user_name: c.user_name,
    user_role: c.user_role,
    user_is_pro:
      c.user_role === "admin" ||
      Boolean(c.pro_until && new Date(c.pro_until).getTime() > Date.now()),
  }));

  return { series, chapters, comments };
}

export function getUserBookmarks(userId: number): SeriesCardItem[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT s.* FROM series s
       JOIN bookmarks b ON b.series_id = s.id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC`
    )
    .all(userId) as Record<string, unknown>[];
  return attachSeriesMeta(rows);
}

export function isBookmarked(userId: number, seriesId: number): boolean {
  const db = getDb();
  const row = db
    .prepare("SELECT 1 FROM bookmarks WHERE user_id = ? AND series_id = ?")
    .get(userId, seriesId);
  return Boolean(row);
}
