import type { MetadataRoute } from "next";
import { getAllGenres, querySeries } from "@/lib/queries";

export const dynamic = "force-dynamic";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://mangabook-eight.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [genres, series] = await Promise.all([
    getAllGenres(),
    querySeries({ sort: "updated" }),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/catalog`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/pro`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  const genreRoutes: MetadataRoute.Sitemap = genres.map((g) => ({
    url: `${SITE_URL}/genre/${g.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const seriesRoutes: MetadataRoute.Sitemap = series.map((s) => ({
    url: `${SITE_URL}/manga/${s.slug}`,
    lastModified: s.updated_at ? new Date(s.updated_at) : new Date(),
    changeFrequency: "daily",
    priority: 0.85,
  }));

  return [...staticRoutes, ...genreRoutes, ...seriesRoutes];
}
