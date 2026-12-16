"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Bookmark,
  Star,
  Eye,
  Calendar,
  User as UserIcon,
  ArrowUpDown,
  CheckCircle2,
  Crown,
  MessageSquare,
  Send,
  Lock,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import type { SeriesCardItem, ChapterItem } from "@/lib/types";
import { formatUzbekRelativeTime } from "@/lib/types";

interface CommentItem {
  id: number;
  content: string;
  created_at: string;
  user_name: string;
  user_is_pro: boolean;
  user_role: string;
}

export function MangaDetailClient({
  series,
  chapters,
  initialComments,
  initialBookmarked,
}: {
  series: SeriesCardItem;
  chapters: ChapterItem[];
  initialComments: CommentItem[];
  initialBookmarked: boolean;
}) {
  const { user, quota, settings } = useAuth();
  const router = useRouter();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [asc, setAsc] = useState(false);
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const sortedChapters = asc ? [...chapters].reverse() : chapters;
  const firstChapter = chapters.length
    ? chapters[chapters.length - 1].chapter_number
    : null;
  const latestChapter = chapters.length ? chapters[0].chapter_number : null;

  const toggleBookmark = async () => {
    if (!user) {
      router.push("/auth");
      return;
    }
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seriesId: series.id }),
    });
    if (res.ok) {
      const data = await res.json();
      setBookmarked(data.bookmarked);
    }
  };

  const postComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/auth");
      return;
    }
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seriesId: series.id, content: commentText }),
      });
      if (res.ok) {
        const data = await res.json();
        setComments((prev) => [data.comment, ...prev]);
        setCommentText("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const readIds = new Set(quota?.read_chapter_ids_today || []);
  const limitReached = Boolean(quota && !quota.is_pro && quota.remaining === 0);

  return (
    <div className="pb-12">
      {/* Blurred Hero Header */}
      <div className="relative overflow-hidden border-b border-slate-800/80 bg-[#0d1320]">
        <div className="absolute inset-0">
          <img
            src={series.cover_url}
            alt=""
            className="h-full w-full object-cover opacity-20 blur-2xl scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f19] via-[#0b0f19]/80 to-[#0b0f19]/50" />
        </div>

        <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="flex flex-col md:flex-row gap-7 items-start">
            {/* Cover */}
            <div className="w-44 sm:w-56 aspect-[2/3] shrink-0 mx-auto md:mx-0 rounded-2xl overflow-hidden ring-2 ring-slate-700/80 shadow-2xl">
              <img
                src={series.cover_url}
                alt={series.title}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Info */}
            <div className="flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-sky-500/20 border border-sky-500/40 px-2.5 py-0.5 text-xs font-bold text-sky-300">
                  {series.type}
                </span>
                <span className="rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
                  {series.status}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {series.rating.toFixed(1)} / {settings.rating_scale || 10}
                </span>
              </div>

              <div>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
                  {series.title}
                </h1>
                {series.alt_title && (
                  <p className="mt-1 text-sm text-slate-400">{series.alt_title}</p>
                )}
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <UserIcon className="w-4 h-4 text-slate-400" />
                  Muallif: <strong className="text-white">{series.author}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  Yil: <strong className="text-white">{series.release_year}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-slate-400" />
                  Ko&apos;rishlar:{" "}
                  <strong className="text-white">
                    {series.views.toLocaleString("ru-RU")}
                  </strong>
                </span>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                {series.description}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {series.genres.map((g) => (
                  <Link
                    key={g.slug}
                    href={`/genre/${g.slug}`}
                    className="rounded-lg border border-slate-700/80 bg-slate-800/70 px-3 py-1 text-xs font-semibold text-slate-200 hover:border-sky-400 hover:text-sky-300 transition"
                  >
                    {g.name}
                  </Link>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {firstChapter !== null && (
                  <Link
                    href={`/manga/${series.slug}/${firstChapter}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 transition"
                  >
                    <BookOpen className="w-4 h-4" />
                    {firstChapter}-bobdan boshlash
                  </Link>
                )}
                {latestChapter !== null && latestChapter !== firstChapter && (
                  <Link
                    href={`/manga/${series.slug}/${latestChapter}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-sky-500/15 border border-sky-500/40 px-5 py-3 text-sm font-bold text-sky-200 hover:bg-sky-500/25 transition"
                  >
                    Oxirgi bob ({latestChapter}-bob)
                  </Link>
                )}
                <button
                  type="button"
                  onClick={toggleBookmark}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                    bookmarked
                      ? "border-amber-400/50 bg-amber-400/15 text-amber-300"
                      : "border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800"
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 ${bookmarked ? "fill-amber-400" : ""}`}
                  />
                  {bookmarked ? "Sevimlilarda" : "Sevimlilarga"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content: Chapters + Comments */}
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Chapters List */}
        <div className="lg:col-span-8 space-y-4">
          {/* Quota Info Banner */}
          {quota && (
            <div
              className={`rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm ${
                quota.is_pro
                  ? "border-amber-400/30 bg-amber-500/10 text-amber-200"
                  : limitReached
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                  : "border-sky-500/30 bg-sky-500/10 text-sky-200"
              }`}
            >
              {quota.is_pro ? (
                <span className="inline-flex items-center gap-2 font-semibold">
                  <Crown className="w-4 h-4 text-amber-400" />
                  PRO obuna faol — barcha boblarni cheksiz o&apos;qishingiz mumkin!
                </span>
              ) : limitReached ? (
                <span className="inline-flex items-center gap-2 font-semibold">
                  <Lock className="w-4 h-4 text-rose-400" />
                  Bugungi {quota.daily_limit} ta bepul bob limitingiz tugadi (bugun
                  ochilgan boblarni qayta o&apos;qishingiz mumkin).
                </span>
              ) : (
                <span>
                  Bugungi bepul limit:{" "}
                  <strong className="text-white">
                    {quota.used_today} / {quota.daily_limit} bob
                  </strong>{" "}
                  o&apos;qildi ({quota.remaining} ta qoldi)
                </span>
              )}
              {!quota.is_pro && (
                <Link
                  href="/pro"
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-950 hover:brightness-110 transition"
                >
                  <Crown className="w-3.5 h-3.5" />
                  PRO — 20 000 so&apos;m
                </Link>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-slate-800 bg-[#131926] overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <h2 className="text-lg font-extrabold text-white">
                Boblar ro&apos;yxati ({chapters.length})
              </h2>
              <button
                type="button"
                onClick={() => setAsc((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0b0f19] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                {asc ? "1-bobdan" : "Oxirgisidan"}
              </button>
            </div>

            {sortedChapters.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-400">
                Hozircha boblar yuklanmagan.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {sortedChapters.map((ch) => {
                  const alreadyReadToday = readIds.has(ch.id);
                  const lockedForFree = limitReached && !alreadyReadToday;
                  return (
                    <Link
                      key={ch.id}
                      href={`/manga/${series.slug}/${ch.chapter_number}`}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-800/50 transition group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-9 w-16 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                            alreadyReadToday
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                              : lockedForFree
                              ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                              : "bg-slate-800 text-sky-300 group-hover:bg-sky-500 group-hover:text-slate-950 transition"
                          }`}
                        >
                          {ch.chapter_number}-bob
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-100 truncate group-hover:text-sky-300">
                            {ch.title || `${ch.chapter_number}-bob`}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatUzbekRelativeTime(ch.created_at)} • {ch.views}{" "}
                            ko&apos;rish
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {alreadyReadToday ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" />
                            <span className="hidden sm:inline">O&apos;qilgan</span>
                          </span>
                        ) : lockedForFree ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/15 border border-amber-400/30 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                            <Crown className="w-3.5 h-3.5" />
                            PRO
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-400 group-hover:text-white">
                            O&apos;qish →
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Comments Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#131926] p-5 space-y-4">
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-sky-400" />
              Izohlar ({comments.length})
            </h2>

            <form onSubmit={postComment} className="space-y-2.5">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  user
                    ? "Fikringizni yozib qoldiring..."
                    : "Izoh yozish uchun hisobingizga kiring..."
                }
                className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] p-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none resize-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 py-2 text-xs font-bold text-slate-950 transition disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                {user ? "Izoh yuborish" : "Kirish va yozish"}
              </button>
            </form>

            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {comments.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">
                  Birinchi bo&apos;lib izoh qoldiring!
                </p>
              ) : (
                comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-800/80 bg-[#0d1320] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-100">
                          {c.user_name}
                        </span>
                        {c.user_is_pro && (
                          <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                            PRO
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500">
                        {formatUzbekRelativeTime(c.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {c.content}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
