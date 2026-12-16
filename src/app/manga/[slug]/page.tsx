import { notFound } from "next/navigation";
import { getSeriesBySlug, isBookmarked } from "@/lib/queries";
import { getCurrentUser } from "@/lib/auth";
import { MangaDetailClient } from "@/components/MangaDetailClient";

export const dynamic = "force-dynamic";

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
