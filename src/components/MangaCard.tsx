import Link from "next/link";
import { Star, Eye, Layers } from "lucide-react";
import type { SeriesCardItem } from "@/lib/types";
import { formatUzbekRelativeTime } from "@/lib/types";

export function MangaCard({ item }: { item: SeriesCardItem }) {
  const typeColor =
    item.type === "Manhua"
      ? "bg-sky-500/90 text-white"
      : item.type === "Manhwa"
      ? "bg-violet-500/90 text-white"
      : "bg-emerald-500/90 text-white";

  return (
    <Link
      href={`/manga/${item.slug}`}
      className="group flex flex-col rounded-2xl border border-slate-800/90 bg-[#131926] overflow-hidden hover:border-sky-500/60 hover:-translate-y-1 transition duration-200 shadow-lg shadow-black/20"
    >
      {/* 2:3 Cover Container */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-900">
        <img
          src={item.cover_url}
          alt={item.title}
          className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
        />

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <span
            className={`rounded-lg px-2 py-0.5 text-[11px] font-bold shadow ${typeColor}`}
          >
            {item.type}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-black/75 backdrop-blur-md px-2 py-0.5 text-[11px] font-bold text-amber-300">
            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            {item.rating.toFixed(1)}
          </span>
        </div>

        {/* Bottom overlay gradient */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0b0f19] via-[#0b0f19]/75 to-transparent p-2.5 pt-10">
          <div className="flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/20 border border-amber-400/30 px-1.5 sm:px-2 py-0.5 text-amber-300 whitespace-nowrap shrink-0">
              <Layers className="w-3 h-3 shrink-0" />
              {item.latest_chapter ? `${item.latest_chapter}-bob` : "Tez kunda"}
            </span>
            <span className="text-slate-300/90 whitespace-nowrap truncate">
              {formatUzbekRelativeTime(item.latest_chapter_at || item.updated_at)}
            </span>
          </div>
        </div>
      </div>

      {/* Info block */}
      <div className="flex flex-1 flex-col justify-between p-3 gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-100 line-clamp-2 group-hover:text-sky-300 transition leading-snug">
            {item.title}
          </h3>
        </div>

        <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-800/70">
          <div className="flex flex-wrap gap-1 overflow-hidden max-h-5">
            {item.genres.slice(0, 2).map((g) => (
              <span
                key={g.slug}
                className="rounded-md bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-300"
              >
                {g.name}
              </span>
            ))}
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 shrink-0">
            <Eye className="w-3 h-3" />
            {item.views >= 1000
              ? `${(item.views / 1000).toFixed(1)}k`
              : item.views}
          </span>
        </div>
      </div>
    </Link>
  );
}
