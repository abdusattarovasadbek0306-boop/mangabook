import Link from "next/link";
import { notFound } from "next/navigation";
import { Tag } from "lucide-react";
import { getAllGenres, getGenreBySlug, querySeries } from "@/lib/queries";
import { MangaCard } from "@/components/MangaCard";

export const dynamic = "force-dynamic";

export default async function GenrePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const genre = await getGenreBySlug(slug);
  if (!genre) notFound();

  const [allGenres, items] = await Promise.all([
    getAllGenres(),
    querySeries({ genreSlug: genre.slug, sort: "popular" }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400 mb-1">
            <Tag className="w-3.5 h-3.5" />
            Janr bo&apos;yicha katalog
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            {genre.name}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Ushbu janrda {items.length} ta manhua/manhwa mavjud
          </p>
        </div>
      </div>

      {/* Genre switcher pills */}
      <div className="flex flex-wrap gap-2">
        {allGenres.map((g) => (
          <Link
            key={g.slug}
            href={`/genre/${g.slug}`}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold border transition ${
              g.slug === genre.slug
                ? "border-sky-400 bg-sky-500/20 text-sky-200"
                : "border-slate-800 bg-[#131926] text-slate-300 hover:border-slate-700 hover:text-white"
            }`}
          >
            {g.name} ({g.count ?? 0})
          </Link>
        ))}
      </div>

      {items.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {items.map((item) => (
            <MangaCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-[#131926] p-12 text-center">
          <p className="text-slate-300 font-semibold">
            Hozircha &quot;{genre.name}&quot; janrida asar qo&apos;shilmagan.
          </p>
        </div>
      )}
    </div>
  );
}
