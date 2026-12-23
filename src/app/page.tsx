import Link from "next/link";
import {
  Flame,
  Clock,
  Crown,
  Sparkles,
  BookOpen,
  ArrowRight,
  Star,
  Infinity as InfinityIcon,
} from "lucide-react";
import { getAllGenres, querySeries } from "@/lib/queries";
import { getSettingsAsync } from "@/lib/auth";
import { MangaCard } from "@/components/MangaCard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [genres, featured, latest, popular, settings] = await Promise.all([
    getAllGenres(),
    querySeries({ featuredOnly: true, sort: "popular", limit: 3 }),
    querySeries({ sort: "updated", limit: 12 }),
    querySeries({ sort: "popular", limit: 6 }),
    getSettingsAsync(),
  ]);
  const hero = featured[0] || latest[0];
  const proPrice = settings.pro_price || "20 000";
  const dailyLimit = settings.daily_free_limit || "7";
  const ratingScale = settings.rating_scale || "10";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-10">
      {/* Hero Spotlight (MangaBox Style) */}
      {hero && (
        <section className="relative overflow-hidden rounded-3xl border border-slate-800/90 bg-[#111827] shadow-2xl">
          {/* Blurred background */}
          <div className="absolute inset-0">
            <img
              src={hero.cover_url}
              alt=""
              className="h-full w-full object-cover opacity-20 blur-2xl scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0b0f19] via-[#0b0f19]/90 to-[#0b0f19]/60" />
          </div>

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-8 lg:p-10 items-center">
            <div className="lg:col-span-8 flex flex-col sm:flex-row gap-6 items-start sm:items-center">
              <Link
                href={`/manga/${hero.slug}`}
                className="shrink-0 w-36 sm:w-44 aspect-[2/3] rounded-2xl overflow-hidden ring-2 ring-amber-400/40 shadow-2xl shadow-black/60 hover:scale-[1.02] transition"
              >
                <img
                  src={hero.cover_url}
                  alt={hero.title}
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 border border-amber-400/30 px-3 py-1 text-xs font-bold text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    Tavsiya etiladi
                  </span>
                  <span className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2.5 py-1 text-xs font-semibold text-sky-300">
                    {hero.type}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {hero.rating.toFixed(1)} / {ratingScale}
                  </span>
                </div>

                <div>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                    {hero.title}
                  </h1>
                  {hero.alt_title && (
                    <p className="mt-1 text-xs sm:text-sm text-slate-400">
                      {hero.alt_title}
                    </p>
                  )}
                </div>

                <p className="text-sm text-slate-300 line-clamp-3 max-w-2xl leading-relaxed">
                  {hero.description}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {hero.genres.map((g) => (
                    <Link
                      key={g.slug}
                      href={`/genre/${g.slug}`}
                      className="rounded-lg bg-slate-800/90 hover:bg-sky-500/20 hover:text-sky-300 px-2.5 py-1 text-xs font-medium text-slate-300 transition"
                    >
                      {g.name}
                    </Link>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {hero.chapter_count > 0 ? (
                    <Link
                      href={`/manga/${hero.slug}/1`}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 transition"
                    >
                      <BookOpen className="w-4 h-4" />
                      1-bobdan o&apos;qish
                    </Link>
                  ) : (
                    <Link
                      href={`/manga/${hero.slug}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 transition"
                    >
                      <BookOpen className="w-4 h-4" />
                      Tez kunda — Batafsil
                    </Link>
                  )}
                  <Link
                    href={`/manga/${hero.slug}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition"
                  >
                    Batafsil ({hero.chapter_count} bob)
                  </Link>
                </div>
              </div>
            </div>

            {/* Right side: Quick Top 3 Trending */}
            <div className="lg:col-span-4 rounded-2xl border border-slate-800/80 bg-[#0d1320]/85 backdrop-blur-md p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-400" />
                  Haftaning eng mashhurlari
                </h2>
                <Link
                  href="/catalog?sort=popular"
                  className="text-xs text-sky-400 hover:underline"
                >
                  Hammasi
                </Link>
              </div>
              <div className="space-y-2.5">
                {popular.slice(0, 3).map((item, i) => (
                  <Link
                    key={item.id}
                    href={`/manga/${item.slug}`}
                    className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-800/70 transition group"
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                        i === 0
                          ? "bg-amber-400/20 text-amber-300"
                          : i === 1
                          ? "bg-sky-400/20 text-sky-300"
                          : "bg-purple-400/20 text-purple-300"
                      }`}
                    >
                      #{i + 1}
                    </span>
                    <img
                      src={item.cover_url}
                      alt={item.title}
                      className="h-12 w-9 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-100 truncate group-hover:text-sky-300">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {item.latest_chapter ? `${item.latest_chapter}-bob` : "Yangi"} • ★{" "}
                        {item.rating.toFixed(1)}/{ratingScale}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Genres Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
            Janrlar bo&apos;yicha tanlang
          </h2>
          <Link
            href="/catalog"
            className="text-xs font-semibold text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
          >
            To&apos;liq katalog <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {genres.map((g) => (
            <Link
              key={g.slug}
              href={`/genre/${g.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#131926] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-sky-500/60 hover:bg-sky-500/10 hover:text-sky-300 transition"
            >
              <span>{g.name}</span>
              <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                {g.count ?? 0}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Updates Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-sky-400" />
            So&apos;nggi yangilanishlar
          </h2>
          <Link
            href="/catalog?sort=updated"
            className="text-sm font-semibold text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
          >
            Barchasi <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {latest.map((item) => (
            <MangaCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* PRO Subscription Promo Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-r from-[#16192c] via-[#1b1736] to-[#122036] p-6 sm:p-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-400/30 px-3 py-1 text-xs font-bold text-amber-300">
              <Crown className="w-3.5 h-3.5" />
              MANGABOOK PRO OBUNA
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Cheklovsiz o&apos;qing — oyiga atigi{" "}
              <span className="text-amber-300">{proPrice} so&apos;m</span>
            </h2>
            <p className="text-sm text-slate-300">
              Bepul foydalanuvchilar kuniga <strong>{dailyLimit} ta bob</strong> o&apos;qiy
              oladi. PRO obunachilar esa kuniga{" "}
              <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                <InfinityIcon className="w-4 h-4" />
                <span>cheksiz boblar</span>
              </span>
              , reklamasiz rejim va maxsus PRO belgiga ega bo&apos;ladi!
            </p>
          </div>
          <Link
            href="/pro"
            className="shrink-0 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-xl shadow-amber-500/20 hover:brightness-110 transition"
          >
            <Crown className="w-4 h-4" />
            PRO Obuna olish
          </Link>
        </div>
      </section>

      {/* Popular Series */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Flame className="w-5 h-5 text-amber-400" />
            Eng ko&apos;p o&apos;qilganlar
          </h2>
          <Link
            href="/catalog?sort=popular"
            className="text-sm font-semibold text-sky-400 hover:text-sky-300 inline-flex items-center gap-1"
          >
            Barchasi <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {popular.map((item) => (
            <MangaCard key={item.id} item={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
