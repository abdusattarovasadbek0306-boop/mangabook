"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Crown,
  Clock,
  Lock,
  BookOpen,
  Maximize2,
  Sun,
  Infinity as InfinityIcon,
  CheckCircle2,
} from "lucide-react";
import { useAuth, type ClientQuota } from "./AuthProvider";

interface ReadResponse {
  allowed: boolean;
  reason?: string;
  newlyConsumed?: boolean;
  series?: { id: number; title: string; slug: string; cover_url: string };
  chapter?: { id: number; chapter_number: number; title: string };
  pages?: { id: number; page_number: number; image_url: string }[];
  allChapters?: { id: number; chapter_number: number; title: string }[];
  prevChapter?: number | null;
  nextChapter?: number | null;
  quota?: ClientQuota;
  proPrice?: string;
  telegramUsername?: string;
  isLoggedIn?: boolean;
  error?: string;
}

function formatCountdown(totalSec: number): string {
  const s = Math.max(0, totalSec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
    sec
  ).padStart(2, "0")}`;
}

export function ReaderClient({
  seriesSlug,
  chapterNumber,
  initialData,
}: {
  seriesSlug: string;
  chapterNumber: string;
  initialData?: ReadResponse;
}) {
  const router = useRouter();
  const { setQuotaDirectly } = useAuth();
  const [data, setData] = useState<ReadResponse | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);
  const [widthMode, setWidthMode] = useState<"normal" | "wide" | "compact">(
    "normal"
  );
  const [brightness, setBrightness] = useState(100);
  const [countdown, setCountdown] = useState<number>(
    initialData?.quota?.reset_in_seconds ?? 0
  );

  useEffect(() => {
    if (initialData) {
      setData(initialData);
      setLoading(false);
      if (initialData.quota) {
        setQuotaDirectly(initialData.quota);
        setCountdown(initialData.quota.reset_in_seconds);
      }
      return;
    }

    let active = true;
    setLoading(true);
    fetch("/api/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seriesSlug, chapterNumber: Number(chapterNumber) }),
    })
      .then(async (res) => {
        const json = (await res.json()) as ReadResponse;
        if (!active) return;
        setData(json);
        if (json.quota) {
          setQuotaDirectly(json.quota);
          setCountdown(json.quota.reset_in_seconds);
        }
      })
      .catch(() => {
        if (active) setData({ allowed: false, error: "Ulanishda xatolik" });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [seriesSlug, chapterNumber, initialData, setQuotaDirectly]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => {
      setCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [countdown]);

  const maxWidthClass =
    widthMode === "compact"
      ? "max-w-xl"
      : widthMode === "wide"
      ? "max-w-5xl"
      : "max-w-3xl";

  return (
    <div className="min-h-screen bg-[#060911] text-slate-100 flex flex-col">
      {/* Top Reader Toolbar */}
      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b0f19]/95 backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href={`/manga/${seriesSlug}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#131926] px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Orqaga</span>
            </Link>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white truncate">
                {data?.series?.title ||
                  (loading ? "Yuklanmoqda..." : "Bob topilmadi")}
              </p>
              <p className="text-[11px] text-slate-400">
                {chapterNumber}-bob
                {data?.chapter?.title ? ` — ${data.chapter.title}` : ""}
              </p>
            </div>
          </div>

          {/* Center Chapter Selector */}
          {data?.allChapters && data.allChapters.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={data.prevChapter === null || data.prevChapter === undefined}
                onClick={() =>
                  router.push(`/manga/${seriesSlug}/${data.prevChapter}`)
                }
                className="rounded-lg border border-slate-800 bg-[#131926] p-1.5 text-slate-300 hover:text-white disabled:opacity-30"
                title="Oldingi bob"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <select
                value={chapterNumber}
                onChange={(e) =>
                  router.push(`/manga/${seriesSlug}/${e.target.value}`)
                }
                className="rounded-lg border border-slate-800 bg-[#131926] px-2.5 py-1.5 text-xs font-bold text-slate-100 focus:border-sky-500 focus:outline-none"
              >
                {data.allChapters.map((c) => (
                  <option key={c.id} value={String(c.chapter_number)}>
                    {c.chapter_number}-bob
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={data.nextChapter === null || data.nextChapter === undefined}
                onClick={() =>
                  router.push(`/manga/${seriesSlug}/${data.nextChapter}`)
                }
                className="rounded-lg border border-slate-800 bg-[#131926] p-1.5 text-slate-300 hover:text-white disabled:opacity-30"
                title="Keyingi bob"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Right: Quota & Display Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {data?.quota && (
              <Link
                href="/pro"
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-extrabold border ${
                  data.quota.is_pro
                    ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                    : data.quota.remaining === 0
                    ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                    : "border-sky-500/30 bg-sky-500/15 text-sky-300"
                }`}
              >
                {data.quota.is_pro ? (
                  <>
                    <Crown className="w-3.5 h-3.5" />
                    <span>PRO ∞</span>
                  </>
                ) : (
                  <>
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      {data.quota.used_today}/{data.quota.daily_limit}
                    </span>
                  </>
                )}
              </Link>
            )}

            <button
              type="button"
              onClick={() =>
                setWidthMode((m) =>
                  m === "normal" ? "wide" : m === "wide" ? "compact" : "normal"
                )
              }
              title="Sahifa kengligi"
              className="hidden sm:inline-flex rounded-lg border border-slate-800 bg-[#131926] p-1.5 text-slate-300 hover:text-white"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setBrightness((b) => (b === 100 ? 80 : b === 80 ? 65 : 100))}
              title="Yorug'lik"
              className="hidden sm:inline-flex rounded-lg border border-slate-800 bg-[#131926] p-1.5 text-slate-300 hover:text-white"
            >
              <Sun className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Reader Body */}
      <div className="flex-1 flex flex-col items-center">
        {loading ? (
          <div className="py-24 text-center space-y-3">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-sky-400" />
            <p className="text-sm text-slate-400">Bob yuklanmoqda...</p>
          </div>
        ) : data?.reason === "DAILY_LIMIT_REACHED" ? (
          /* 7-CHAPTER LIMIT PAYWALL */
          <div className="mx-auto max-w-xl px-4 py-14 w-full">
            <div className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-b from-[#161c2e] to-[#0d1220] p-7 sm:p-9 text-center shadow-2xl space-y-6">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-300">
                <Lock className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-500/30 px-3 py-1 text-xs font-bold text-rose-300">
                  Kunlik bepul limit tugadi ({data.quota?.used_today}/
                  {data.quota?.daily_limit} bob)
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
                  Bugungi 7 ta bepul bobingiz tugadi!
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  <strong>{data.series?.title}</strong> — {chapterNumber}-bobni
                  hoziroq o&apos;qish uchun <strong>MANGABOOK PRO</strong>{" "}
                  obunasiga o&apos;ting yoki limit yangilanishini kuting.
                </p>
              </div>

              {/* Countdown Timer to Tashkent Midnight */}
              <div className="rounded-2xl border border-slate-800 bg-[#090d16] p-4 flex items-center justify-center gap-3">
                <Clock className="w-5 h-5 text-sky-400" />
                <div className="text-left">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                    Keyingi 7 ta bepul bobgacha (Toshkent vaqti)
                  </p>
                  <p className="text-xl font-extrabold font-mono text-sky-300">
                    {formatCountdown(countdown)}
                  </p>
                </div>
              </div>

              {/* PRO Benefits Card */}
              <div className="rounded-2xl border border-amber-400/30 bg-amber-500/5 p-5 text-left space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 font-extrabold text-amber-300">
                    <Crown className="w-5 h-5" />
                    MANGABOOK PRO
                  </span>
                  <span className="text-lg font-extrabold text-white">
                    {data.proPrice || "20 000"}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      so&apos;m / oy
                    </span>
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="inline-flex items-center gap-1">
                      Kuniga <InfinityIcon className="w-4 h-4 text-amber-300" />{" "}
                      <strong>cheksiz</strong> bob o&apos;qish
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    Reklamasiz va tez yuklanuvchi o&apos;qish rejimi
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
                    Profilingiz va izohlarda maxsus PRO belgisi
                  </li>
                </ul>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href="/pro"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 transition"
                >
                  <Crown className="w-4 h-4" />
                  PRO obunaga o&apos;tish (20 000 so&apos;m)
                </Link>
                <Link
                  href={`/manga/${seriesSlug}`}
                  className="rounded-xl border border-slate-700 bg-slate-800/70 px-5 py-3.5 text-sm font-bold text-slate-200 hover:bg-slate-800 transition"
                >
                  Boblar ro&apos;yxatiga
                </Link>
              </div>
            </div>
          </div>
        ) : !data?.allowed ? (
          <div className="py-20 text-center space-y-4">
            <p className="text-lg font-bold text-rose-400">
              {data?.error || "Bob topilmadi"}
            </p>
            <Link
              href={`/manga/${seriesSlug}`}
              className="inline-block rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950"
            >
              Manhua sahifasiga qaytish
            </Link>
          </div>
        ) : (
          /* VERTICAL SEAMLESS WEBTOON PAGES */
          <>
            {/* Subtle info strip */}
            {data.quota && !data.quota.is_pro && (
              <div className="w-full bg-[#0d1320] border-b border-slate-800/70 py-2 px-4 text-center text-xs text-slate-300">
                Bugungi bepul o&apos;qish:{" "}
                <strong className="text-sky-300">
                  {data.quota.used_today} / {data.quota.daily_limit} bob
                </strong>{" "}
                ({data.quota.remaining} ta bepul bob qoldi) •{" "}
                <Link
                  href="/pro"
                  className="font-bold text-amber-300 hover:underline"
                >
                  PRO (20 000 so&apos;m/oy) — Cheksiz
                </Link>
              </div>
            )}

            <div
              className={`w-full ${maxWidthClass} mx-auto py-4 px-2 sm:px-0`}
              style={{ filter: `brightness(${brightness}%)` }}
            >
              <div className="flex flex-col">
                {(data.pages || []).map((p, pageIdx) => (
                  <img
                    key={p.id}
                    src={p.image_url}
                    alt={`${data.series?.title} ${chapterNumber}-bob ${p.page_number}-sahifa`}
                    loading={pageIdx < 2 ? "eager" : "lazy"}
                    fetchPriority={pageIdx === 0 ? "high" : "auto"}
                    decoding="async"
                    className="w-full h-auto block select-none bg-[#0b0f19]"
                  />
                ))}
              </div>
            </div>

            {/* Bottom Chapter Navigation */}
            <div className="w-full max-w-3xl mx-auto px-4 py-8">
              <div className="rounded-2xl border border-slate-800 bg-[#131926] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button
                  type="button"
                  disabled={
                    data.prevChapter === null || data.prevChapter === undefined
                  }
                  onClick={() =>
                    router.push(`/manga/${seriesSlug}/${data.prevChapter}`)
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0b0f19] px-5 py-3 text-sm font-bold text-slate-200 hover:border-sky-500 disabled:opacity-35 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Oldingi bob
                </button>

                <Link
                  href={`/manga/${seriesSlug}`}
                  className="text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Barcha boblar ({data.allChapters?.length || 0})
                </Link>

                <button
                  type="button"
                  disabled={
                    data.nextChapter === null || data.nextChapter === undefined
                  }
                  onClick={() =>
                    router.push(`/manga/${seriesSlug}/${data.nextChapter}`)
                  }
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-6 py-3 text-sm font-extrabold text-slate-950 hover:brightness-110 disabled:opacity-35 transition"
                >
                  Keyingi bob ({data.nextChapter ? `${data.nextChapter}-bob` : "Yo'q"})
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
