export interface GenreItem {
  id: number;
  name: string;
  slug: string;
  count?: number;
}

export interface SeriesCardItem {
  id: number;
  title: string;
  alt_title: string;
  slug: string;
  description: string;
  cover_url: string;
  type: string;
  status: string;
  author: string;
  release_year: number;
  rating: number;
  views: number;
  is_featured: number;
  updated_at: string;
  chapter_count: number;
  latest_chapter: number | null;
  latest_chapter_at: string | null;
  genres: GenreItem[];
}

export interface ChapterItem {
  id: number;
  series_id: number;
  chapter_number: number;
  title: string;
  views: number;
  created_at: string;
}

export function formatUzbekRelativeTime(iso: string | null): string {
  if (!iso) return "Yaqinda";
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return "Hozirgina";
  if (mins < 60) return `${mins} daq oldin`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} soat oldin`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} kun oldin`;
  return new Date(iso).toLocaleDateString("uz-UZ");
}
