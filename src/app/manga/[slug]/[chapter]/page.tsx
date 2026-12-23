import { cookies } from "next/headers";
import { ReaderClient } from "@/components/ReaderClient";
import { GUEST_COOKIE, SESSION_COOKIE } from "@/lib/auth";
import { loadChapterForReader } from "@/lib/reader";

export const dynamic = "force-dynamic";

export default async function ChapterReaderPage({
  params,
}: {
  params: Promise<{ slug: string; chapter: string }>;
}) {
  const { slug, chapter } = await params;

  // Preload chapter directly during SSR for logged-in users and returning guests
  // to eliminate the extra client-side /api/read round-trip (~2s faster).
  const cookieStore = await cookies();
  const hasIdentity = Boolean(
    cookieStore.get(SESSION_COOKIE)?.value ||
      cookieStore.get(GUEST_COOKIE)?.value
  );

  let initialData = undefined;
  if (hasIdentity) {
    try {
      const result = await loadChapterForReader(slug, Number(chapter));
      initialData = result.data;
    } catch (err) {
      console.error("SSR chapter preload error:", err);
    }
  }

  return (
    <ReaderClient
      seriesSlug={slug}
      chapterNumber={chapter}
      initialData={initialData}
    />
  );
}
