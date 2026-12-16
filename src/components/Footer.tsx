"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Crown, BookOpen } from "lucide-react";

export function Footer() {
  const pathname = usePathname();
  if (pathname && /^\/manga\/[^/]+\/[^/]+$/.test(pathname)) {
    return null;
  }

  return (
    <footer className="mt-16 border-t border-slate-800/80 bg-[#080c14]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="MANGABOOK"
              className="h-11 w-11 rounded-xl object-cover ring-1 ring-amber-400/40"
            />
            <div>
              <div className="text-lg font-extrabold tracking-tight">
                <span className="text-amber-400">MANGA</span>
                <span className="text-sky-400">BOOK</span>
              </div>
              <p className="text-xs text-slate-400">
                O&apos;zbek tilidagi zamonaviy manhua, manhwa va manga platformasi
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm text-slate-400">
            <Link href="/catalog" className="hover:text-white transition">
              Katalog
            </Link>
            <Link href="/genre/komediya" className="hover:text-white transition">
              Komediya
            </Link>
            <Link href="/genre/jangari" className="hover:text-white transition">
              Jangari
            </Link>
            <Link href="/genre/murim" className="hover:text-white transition">
              Murim
            </Link>
            <Link
              href="/pro"
              className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold transition"
            >
              <Crown className="w-4 h-4" />
              PRO Obuna (20 000 so&apos;m/oy)
            </Link>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} MANGABOOK. Barcha huquqlar himoyalangan.</p>
          <p className="inline-flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-sky-400" />
            Bepul: kuniga 7 bob • PRO: kuniga cheksiz boblar
          </p>
        </div>
      </div>
    </footer>
  );
}
