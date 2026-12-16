import { ReaderClient } from "@/components/ReaderClient";

export const dynamic = "force-dynamic";

export default async function ChapterReaderPage({
  params,
}: {
  params: Promise<{ slug: string; chapter: string }>;
}) {
  const { slug, chapter } = await params;
  return <ReaderClient seriesSlug={slug} chapterNumber={chapter} />;
}
