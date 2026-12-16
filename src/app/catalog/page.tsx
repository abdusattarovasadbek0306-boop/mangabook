import Link from "next/link";
import { Filter, Search } from "lucide-react";
import { getAllGenres, querySeries } from "@/lib/queries";
import { MangaCard } from "@/components/MangaCard";

export const dynamic = "force-dynamic";

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    genre?: string;
    type?: string;
    status?: string;
    sort?: string;
  }>;
}) {
  const params = await searchParams;
  const q = params.q || "";
  const genre = params.genre || "";
  const type = params.type || "all";
  const status = params.status || "all";
  const sort = (params.sort as "updated" | "popular" | "rating" | "new") || "updated";

  const [genres, items] = await Promise.all([
    getAllGenres(),
    querySeries({
      search: q,
      genreSlug: genre || undefined,
      type,
      status,
      sort,
    }),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Manhua va Manhwa Katalogi
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Jami {items.length} ta asar topildi
        </p>
      </div>

      {/* Filter Bar */}
      <form
        method="GET"
        action="/catalog"
        className="rounded-2xl border border-slate-800 bg-[#131926] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
      >
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Nomi bo'yicha qidirish..."
            className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>

        <select
          name="genre"
          defaultValue={genre}
          className="rounded-xl border border-slate-800 bg-[#0b0f19] px-3 py-2 text-sm text-slate-200 focus:border-sky-500 focus:outline-none"
        >
          <option value="">Barcha janrlar</option>
          {genres.map((g) => (
            <option key={g.slug} value={g.slug}>
              {g.name} ({g.count})
            </option>
          ))}
        </select>

        <select
          name="type"
          defaultValue={type}
          className="rounded-xl border border-slate-800 bg-[#0b0f19] px-3 py-2 text-sm text-slate-200 focus:border-sky-500 focus:outline-none"
        >
          <option value="all">Barcha turlar</option>
          <option value="Manhua">Manhua</option>
          <option value="Manhwa">Manhwa</option>
          <option value="Manga">Manga</option>
        </select>

        <select
          name="sort"
          defaultValue={sort}
          className="rounded-xl border border-slate-800 bg-[#0b0f19] px-3 py-2 text-sm text-slate-200 focus:border-sky-500 focus:outline-none"
        >
          <option value="updated">So&apos;nggi yangilangan</option>
          <option value="popular">Eng mashhur</option>
          <option value="rating">Yuqori reyting</option>
          <option value="new">Yangi qo&apos;shilgan</option>
        </select>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 px-4 py-2 text-sm font-bold text-slate-950 transition"
        >
          <Filter className="w-4 h-4" />
          Saralash
        </button>
      </form>

      {/* Results Grid */}
      {items.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {items.map((item) => (
            <MangaCard key={item.id} item={item} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-[#131926] p-12 text-center space-y-3">
          <p className="text-lg font-bold text-white">Hech narsa topilmadi</p>
          <p className="text-sm text-slate-400">
            Boshqa janr yoki qidiruv so&apos;zini sinab ko&apos;ring.
          </p>
          <Link
            href="/catalog"
            className="inline-block rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950"
          >
            Filtrlarni tozalash
          </Link>
        </div>
      )}
    </div>
  );
}
