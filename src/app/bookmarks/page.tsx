"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, LogIn } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { MangaCard } from "@/components/MangaCard";
import type { SeriesCardItem } from "@/lib/types";

export default function BookmarksPage() {
  const { user, loading } = useAuth();
  const [items, setItems] = useState<SeriesCardItem[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      setFetching(false);
      return;
    }
    fetch("/api/bookmarks")
      .then((r) => r.json())
      .then((d) => setItems(d.bookmarks || []))
      .finally(() => setFetching(false));
  }, [user, loading]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center gap-2.5">
        <Bookmark className="w-6 h-6 text-sky-400" />
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Sevimli asarlarim
        </h1>
      </div>

      {!loading && !user ? (
        <div className="rounded-3xl border border-slate-800 bg-[#131926] p-10 text-center space-y-4 max-w-lg mx-auto">
          <p className="text-lg font-bold text-white">
            Sevimlilarni saqlash uchun tizimga kiring
          </p>
          <p className="text-sm text-slate-400">
            Hisobingizga kirsangiz, yoqtirgan manhualaringiz har doim qo&apos;l
            ostingizda saqlanadi.
          </p>
          <Link
            href="/auth"
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400 transition"
          >
            <LogIn className="w-4 h-4" />
            Kirish / Ro&apos;yxatdan o&apos;tish
          </Link>
        </div>
      ) : fetching ? (
        <p className="text-sm text-slate-400">Yuklanmoqda...</p>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-[#131926] p-10 text-center space-y-3">
          <p className="text-lg font-bold text-white">Ro&apos;yxat hozircha bo&apos;sh</p>
          <p className="text-sm text-slate-400">
            Katalogdan yoqtirgan manhuangizni ochib, &quot;Sevimlilarga qo&apos;shish&quot;
            tugmasini bosing.
          </p>
          <Link
            href="/catalog"
            className="inline-block rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            Katalogga o&apos;tish
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {items.map((item) => (
            <MangaCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
