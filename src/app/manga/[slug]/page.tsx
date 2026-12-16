import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSeriesBySlug, isBookmarked } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";
import { MangaDetailClient } from "@/components/MangaDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getSeriesBySlug(slug);
  if (!data) return { title: "Manhua topilmadi" };
  return {
    title: `${data.series.title} — O'zbek tilida o'qish`,
    description: data.series.description.slice(0, 160),
    openGraph: {
      title: `${data.series.title} | MANGABOOK`,
      description: data.series.description.slice(0, 160),
      images: [{ url: data.series.cover_url }],
    },
  };
}

export default async function MangaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getSeriesBySlug(slug);
  if (!data) notFound();

  const user = await getCurrentUser();
  const bookmarked = user ? await isBookmarked(user.id, data.series.id) : false;

  return (
    <MangaDetailClient
      series={data.series}
      chapters={data.chapters}
      initialComments={data.comments}
      initialBookmarked={bookmarked}
    />
  );
}
