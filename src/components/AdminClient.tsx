"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  PlusCircle,
  Upload,
  Users,
  Settings,
  Crown,
  Trash2,
  BookOpen,
  Layers,
  CheckCircle2,
  XCircle,
  Save,
  ExternalLink,
  Star,
  FileText,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import type { GenreItem, SeriesCardItem } from "@/lib/types";
import {
  convertPdfToImages,
  optimizeUploadedImage,
  isImageFile,
  isPdfFile,
} from "@/lib/pdf-client";

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  role: string;
  pro_until: string | null;
  is_pro: boolean;
  reads_today: number;
  created_at: string;
}

interface ProRequestRow {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  contact: string;
  note: string;
  status: string;
  created_at: string;
}

interface AdminStats {
  totalSeries: number;
  totalChapters: number;
  totalUsers: number;
  activeProUsers: number;
  readsToday: number;
}

export function AdminClient({ genres }: { genres: GenreItem[] }) {
  const { user, loading, refresh } = useAuth();
  const [tab, setTab] = useState<"series" | "chapters" | "users" | "settings">(
    "series"
  );

  const [seriesList, setSeriesList] = useState<SeriesCardItem[]>([]);
  const [usersList, setUsersList] = useState<AdminUserRow[]>([]);
  const [proRequests, setProRequests] = useState<ProRequestRow[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  // New Series Form
  const [sTitle, setSTitle] = useState("");
  const [sAlt, setSAlt] = useState("");
  const [sAuthor, setSAuthor] = useState("");
  const [sType, setSType] = useState("Manhua");
  const [sStatus, setSStatus] = useState("Davom etmoqda");
  const [sYear, setSYear] = useState("2026");
  const [sRating, setSRating] = useState("9.0");
  const [sDesc, setSDesc] = useState("");
  const [sFeatured, setSFeatured] = useState(false);
  const [sGenres, setSGenres] = useState<number[]>([]);
  const [sCoverFile, setSCoverFile] = useState<File | null>(null);
  const [busySeries, setBusySeries] = useState(false);
  const [ratingEdits, setRatingEdits] = useState<Record<number, string>>({});

  // Upload Chapter Form
  const [cSeriesId, setCSeriesId] = useState("");
  const [cNum, setCNum] = useState("");
  const [cTitle, setCTitle] = useState("");
  const [cFiles, setCFiles] = useState<FileList | null>(null);
  const [busyChapter, setBusyChapter] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [chapterError, setChapterError] = useState("");
  const [chapterSuccess, setChapterSuccess] = useState("");
  const [chaptersList, setChaptersList] = useState<
    { id: number; chapter_number: number; title: string; views: number }[]
  >([]);
  const chapterFileInputRef = useRef<HTMLInputElement | null>(null);

  // Settings Form
  const [setProPrice, setSetProPrice] = useState("20 000");
  const [setDailyLimit, setSetDailyLimit] = useState("7");
  const [setRatingScale, setSetRatingScale] = useState("10");
  const [setTelegram, setSetTelegram] = useState("");
  const [setCard, setSetCard] = useState("");
  const [busySettings, setBusySettings] = useState(false);

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(async () => {
    const [sRes, uRes, cfgRes] = await Promise.all([
      fetch("/api/admin/series"),
      fetch("/api/admin/users"),
      fetch("/api/admin/settings"),
    ]);
    if (sRes.ok) {
      const sd = await sRes.json();
      const list = (sd.series || []) as SeriesCardItem[];
      setSeriesList(list);
      const nextEdits: Record<number, string> = {};
      list.forEach((item) => {
        nextEdits[item.id] = item.rating.toFixed(1);
      });
      setRatingEdits(nextEdits);
      if (!cSeriesId && list.length) {
        setCSeriesId(String(list[0].id));
      }
    }
    if (uRes.ok) {
      const ud = await uRes.json();
      setUsersList(ud.users || []);
      setProRequests(ud.proRequests || []);
      setStats(ud.stats || null);
    }
    if (cfgRes.ok) {
      const cd = await cfgRes.json();
      if (cd.settings) {
        setSetProPrice(cd.settings.pro_price || "20 000");
        setSetDailyLimit(cd.settings.daily_free_limit || "7");
        setSetRatingScale(cd.settings.rating_scale || "10");
        setSetTelegram(cd.settings.telegram_username || "");
        setSetCard(cd.settings.payment_card || "");
      }
    }
  }, [cSeriesId]);

  const loadChapters = useCallback(async (seriesId: string) => {
    if (!seriesId) {
      setChaptersList([]);
      return;
    }
    const res = await fetch(
      `/api/admin/chapters?series_id=${encodeURIComponent(seriesId)}`
    );
    if (res.ok) {
      const d = await res.json();
      setChaptersList(d.chapters || []);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      loadAll();
    }
  }, [user, loadAll]);

  useEffect(() => {
    if (user?.role === "admin" && cSeriesId) {
      loadChapters(cSeriesId);
    }
  }, [user, cSeriesId, loadChapters]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center text-slate-400">
        Yuklanmoqda...
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <ShieldCheck className="mx-auto w-12 h-12 text-purple-400" />
        <h1 className="text-2xl font-extrabold text-white">
          Admin ruxsati talab qilinadi
        </h1>
        <p className="text-sm text-slate-400">
          Admin panelga kirish uchun administrator hisobingiz bilan tizimga
          kiring.
        </p>
        <Link
          href="/auth"
          className="inline-block rounded-xl bg-purple-500 px-5 py-2.5 text-sm font-bold text-white"
        >
          Admin sifatida kirish
        </Link>
      </div>
    );
  }

  const toggleGenre = (id: number) => {
    setSGenres((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreateSeries = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusySeries(true);
    try {
      const fd = new FormData();
      fd.append("title", sTitle);
      fd.append("alt_title", sAlt);
      fd.append("author", sAuthor || "MANGABOOK");
      fd.append("type", sType);
      fd.append("status", sStatus);
      fd.append("release_year", sYear);
      fd.append("rating", sRating);
      fd.append("description", sDesc);
      fd.append("is_featured", sFeatured ? "true" : "false");
      sGenres.forEach((g) => fd.append("genre_ids", String(g)));
      if (sCoverFile) fd.append("cover", sCoverFile);

      const res = await fetch("/api/admin/series", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Xatolik");
        return;
      }
      showToast("ok", `"${sTitle}" muvaffaqiyatli qo'shildi!`);
      setSTitle("");
      setSAlt("");
      setSDesc("");
      setSGenres([]);
      setSCoverFile(null);
      await loadAll();
    } finally {
      setBusySeries(false);
    }
  };

  const handleUpdateRating = async (id: number, title: string) => {
    const val = Number(ratingEdits[id]);
    const maxScale = Number(setRatingScale) || 10;
    if (!Number.isFinite(val) || val < 0 || val > maxScale) {
      showToast("err", `Reyting 0 dan ${maxScale} gacha bo'lishi kerak`);
      return;
    }
    const res = await fetch("/api/admin/series", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, rating: val }),
    });
    if (res.ok) {
      showToast("ok", `"${title}" reytingi ${val.toFixed(1)}/${maxScale} ga yangilandi!`);
      await loadAll();
    } else {
      const d = await res.json().catch(() => ({}));
      showToast("err", d.error || "Reyting saqlanmadi");
    }
  };

  const handleDeleteSeries = async (id: number, title: string) => {
    if (!confirm(`"${title}" manhuasini va barcha boblarini o'chirasizmi?`)) {
      return;
    }
    const res = await fetch("/api/admin/series", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      showToast("ok", "Manhua o'chirildi");
      await loadAll();
    }
  };

  const handleUploadChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    setChapterError("");
    setChapterSuccess("");

    if (!cFiles || cFiles.length === 0) {
      const msg = "Kamida 1 ta PDF yoki rasm fayl tanlang";
      setChapterError(msg);
      showToast("err", msg);
      return;
    }

    const rawFiles = Array.from(cFiles).sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { numeric: true })
    );

    const unsupported = rawFiles.find((f) => !isPdfFile(f) && !isImageFile(f));
    if (unsupported) {
      const msg = `"${unsupported.name}" qo'llab-quvvatlanmaydigan format. Faqat PDF yoki rasm (.jpg, .png, .webp) fayllarni yuklang.`;
      setChapterError(msg);
      showToast("err", msg);
      return;
    }

    setBusyChapter(true);
    setUploadProgress("Fayllar tayyorlanmoqda...");
    try {
      const preparedPages: File[] = [];

      for (const f of rawFiles) {
        if (isPdfFile(f)) {
          setUploadProgress(`PDF ochilmoqda: ${f.name}...`);
          const pdfPages = await convertPdfToImages(
            f,
            (cur, total) => {
              setUploadProgress(
                `PDF rasmlarga ajratilmoqda: ${cur} / ${total} sahifa...`
              );
            },
            preparedPages.length + 1
          );
          preparedPages.push(...pdfPages);
        } else {
          setUploadProgress(`Rasm optimallashtirilmoqda: ${f.name}...`);
          const optimized = await optimizeUploadedImage(
            f,
            preparedPages.length + 1
          );
          preparedPages.push(...optimized);
        }
      }

      if (preparedPages.length === 0) {
        throw new Error("Yuklash uchun sahifa topilmadi");
      }

      const totalOptimizedMb = (
        preparedPages.reduce((sum, f) => sum + f.size, 0) /
        (1024 * 1024)
      ).toFixed(2);

      // Split into <= 2.5 MB batches so Vercel's 4.5 MB payload limit is never exceeded
      const MAX_BATCH_BYTES = 2.5 * 1024 * 1024;
      const batches: File[][] = [];
      let current: File[] = [];
      let currentSize = 0;
      for (const f of preparedPages) {
        if (current.length > 0 && currentSize + f.size > MAX_BATCH_BYTES) {
          batches.push(current);
          current = [];
          currentSize = 0;
        }
        current.push(f);
        currentSize += f.size;
      }
      if (current.length > 0) batches.push(current);

      let chapterId: number | null = null;
      let uploaded = 0;

      for (const batch of batches) {
        setUploadProgress(
          `Serverga yuklanmoqda: ${uploaded} / ${preparedPages.length} sahifa...`
        );
        const fd = new FormData();
        fd.append("series_id", cSeriesId);
        fd.append("chapter_number", cNum);
        fd.append("title", cTitle);
        fd.append("start_page", String(uploaded + 1));
        if (chapterId !== null) fd.append("chapter_id", String(chapterId));
        batch.forEach((f) => fd.append("pages", f));

        const res = await fetch("/api/admin/chapters", {
          method: "POST",
          body: fd,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const errMsg =
            res.status === 413
              ? "Fayl hajmi server limitidan (4.5 MB) oshib ketdi. Kichikroq fayl yuklang."
              : data.error || `Bob yuklanmadi (HTTP ${res.status})`;
          setChapterError(errMsg);
          showToast("err", errMsg);
          return;
        }
        chapterId = data.chapterId ?? chapterId;
        uploaded += batch.length;
      }

      const okMsg = `${cNum}-bob muvaffaqiyatli yuklandi (${preparedPages.length} ta sahifa, siqilgan hajm: ${totalOptimizedMb} MB)!`;
      setChapterSuccess(okMsg);
      showToast("ok", okMsg);
      setCNum("");
      setCTitle("");
      setCFiles(null);
      setUploadProgress("");
      if (chapterFileInputRef.current) {
        chapterFileInputRef.current.value = "";
      }
      await Promise.all([loadAll(), loadChapters(cSeriesId)]);
    } catch (err) {
      console.error("Chapter upload error:", err);
      const errMsg =
        err instanceof Error && err.message
          ? `Yuklashda xatolik: ${err.message}`
          : "Yuklashda kutilmagan xatolik yuz berdi. Internet ulanishini tekshirib qayta urinib ko'ring.";
      setChapterError(errMsg);
      showToast("err", errMsg);
    } finally {
      setBusyChapter(false);
    }
  };

  const handleDeleteChapter = async (id: number, chapterNumber: number) => {
    if (!confirm(`${chapterNumber}-bobni o'chirasizmi?`)) return;
    const res = await fetch("/api/admin/chapters", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      showToast("ok", `${chapterNumber}-bob o'chirildi`);
      await Promise.all([loadAll(), loadChapters(cSeriesId)]);
    } else {
      const d = await res.json().catch(() => ({}));
      showToast("err", d.error || "Bob o'chirilmadi");
    }
  };

  const handleProAction = async (
    userId: number,
    action: "grant_pro" | "revoke_pro" | "reject_request",
    requestId?: number
  ) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, action, days: 30, requestId }),
    });
    if (res.ok) {
      showToast(
        "ok",
        action === "grant_pro"
          ? "Foydalanuvchiga 30 kunlik PRO yoqildi!"
          : action === "revoke_pro"
          ? "PRO obuna o'chirildi"
          : "So'rov rad etildi"
      );
      await loadAll();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusySettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pro_price: setProPrice,
          daily_free_limit: setDailyLimit,
          rating_scale: setRatingScale,
          telegram_username: setTelegram,
          payment_card: setCard,
        }),
      });
      if (res.ok) {
        showToast("ok", "Sozlamalar saqlandi!");
        await refresh();
      }
    } finally {
      setBusySettings(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-400">
            <ShieldCheck className="w-4 h-4" />
            MANGABOOK Boshqaruv Markazi
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
            Admin Panel
          </h1>
        </div>

        {toast && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-bold border ${
              toast.type === "ok"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                : "border-rose-500/40 bg-rose-500/15 text-rose-300"
            }`}
          >
            {toast.text}
          </div>
        )}
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-2xl border border-slate-800 bg-[#131926] p-4">
            <p className="text-xs text-slate-400">Jami Manhua</p>
            <p className="text-2xl font-extrabold text-white mt-1">
              {stats.totalSeries}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#131926] p-4">
            <p className="text-xs text-slate-400">Jami Boblar</p>
            <p className="text-2xl font-extrabold text-sky-400 mt-1">
              {stats.totalChapters}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#131926] p-4">
            <p className="text-xs text-slate-400">Foydalanuvchilar</p>
            <p className="text-2xl font-extrabold text-white mt-1">
              {stats.totalUsers}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
            <p className="text-xs text-amber-300">Faol PRO</p>
            <p className="text-2xl font-extrabold text-amber-300 mt-1">
              {stats.activeProUsers}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#131926] p-4 col-span-2 sm:col-span-1">
            <p className="text-xs text-slate-400">Bugungi o&apos;qishlar</p>
            <p className="text-2xl font-extrabold text-emerald-400 mt-1">
              {stats.readsToday}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: "series", label: "Manhualar", icon: BookOpen },
          { id: "chapters", label: "Bob yuklash", icon: Upload },
          {
            id: "users",
            label: `Foydalanuvchilar & PRO (${
              proRequests.filter((r) => r.status === "pending").length
            })`,
            icon: Users,
          },
          { id: "settings", label: "Sozlamalar", icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
                active
                  ? "bg-sky-500 text-slate-950"
                  : "bg-[#131926] border border-slate-800 text-slate-300 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SERIES */}
      {tab === "series" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Add New Series Form */}
          <form
            onSubmit={handleCreateSeries}
            className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#131926] p-5 space-y-4 h-fit"
          >
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-sky-400" />
              Yangi Manhua qo&apos;shish
            </h2>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nomi *</label>
                <input
                  required
                  value={sTitle}
                  onChange={(e) => setSTitle(e.target.value)}
                  placeholder="Masalan: Yolg'iz Qilichboz"
                  className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Inglizcha / asl nomi
                  </label>
                  <input
                    value={sAlt}
                    onChange={(e) => setSAlt(e.target.value)}
                    placeholder="Lone Swordsman"
                    className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Muallif</label>
                  <input
                    value={sAuthor}
                    onChange={(e) => setSAuthor(e.target.value)}
                    placeholder="Muallif ismi"
                    className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Turi</label>
                  <select
                    value={sType}
                    onChange={(e) => setSType(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="Manhua">Manhua</option>
                    <option value="Manhwa">Manhwa</option>
                    <option value="Manga">Manga</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Holati</label>
                  <select
                    value={sStatus}
                    onChange={(e) => setSStatus(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-2.5 py-2 text-xs text-white"
                  >
                    <option value="Davom etmoqda">Davom etmoqda</option>
                    <option value="Tugallangan">Tugallangan</option>
                    <option value="To'xtatilgan">To&apos;xtatilgan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Yil</label>
                  <input
                    type="number"
                    value={sYear}
                    onChange={(e) => setSYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-2.5 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-amber-300 mb-1">
                    Reyting (0–{setRatingScale})
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max={setRatingScale}
                    value={sRating}
                    onChange={(e) => setSRating(e.target.value)}
                    className="w-full rounded-xl border border-amber-500/40 bg-[#0b0f19] px-2.5 py-2 text-xs font-bold text-amber-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Muqova rasmi (JPG/PNG/WebP)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setSCoverFile(e.target.files?.[0] || null)}
                  className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-sky-500 file:px-2.5 file:py-1 file:text-xs file:font-bold file:text-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Janrlar</label>
                <div className="flex flex-wrap gap-1.5">
                  {genres.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => toggleGenre(g.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold border transition ${
                        sGenres.includes(g.id)
                          ? "border-sky-400 bg-sky-500/20 text-sky-200"
                          : "border-slate-800 bg-[#0b0f19] text-slate-400"
                      }`}
                    >
                      {g.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Tavsif</label>
                <textarea
                  rows={3}
                  value={sDesc}
                  onChange={(e) => setSDesc(e.target.value)}
                  placeholder="Asar haqida qisqacha ma'lumot..."
                  className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] p-3 text-xs text-white"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sFeatured}
                  onChange={(e) => setSFeatured(e.target.checked)}
                  className="rounded"
                />
                Bosh sahifada asosiy bannerda ko&apos;rsatish
              </label>
            </div>

            <button
              type="submit"
              disabled={busySeries}
              className="w-full rounded-xl bg-sky-500 hover:bg-sky-400 py-2.5 text-sm font-extrabold text-slate-950 transition disabled:opacity-60"
            >
              {busySeries ? "Saqlanmoqda..." : "Manhuani qo'shish"}
            </button>
          </form>

          {/* Existing Series Table */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#131926] overflow-hidden">
            <div className="border-b border-slate-800 px-5 py-4">
              <h2 className="text-base font-extrabold text-white">
                Barcha Manhualar ({seriesList.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-800/70">
              {seriesList.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-800/30"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={s.cover_url}
                      alt={s.title}
                      className="h-14 w-10 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {s.title}
                      </p>
                      <p className="text-xs text-slate-400">
                        {s.type} • {s.chapter_count} bob • {s.views} ko&apos;rish
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                    <div className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-[#0b0f19] px-2 py-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max={setRatingScale}
                        value={ratingEdits[s.id] ?? s.rating.toFixed(1)}
                        onChange={(e) =>
                          setRatingEdits((prev) => ({
                            ...prev,
                            [s.id]: e.target.value,
                          }))
                        }
                        className="w-12 bg-transparent text-xs font-bold text-amber-300 focus:outline-none text-center"
                      />
                      <span className="text-[10px] text-slate-500">
                        /{setRatingScale}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateRating(s.id, s.title)}
                        className="ml-1 rounded-lg bg-amber-400 hover:bg-amber-300 px-2 py-0.5 text-[10px] font-extrabold text-slate-950 transition"
                        title="Reytingni saqlash"
                      >
                        Saqlash
                      </button>
                    </div>
                    <Link
                      href={`/manga/${s.slug}`}
                      className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:text-sky-400"
                      title="Ko'rish"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDeleteSeries(s.id, s.title)}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20"
                      title="O'chirish"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD CHAPTER */}
      {tab === "chapters" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleUploadChapter}
          className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#131926] p-6 space-y-5"
        >
          <div>
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-sky-400" />
              Yangi bob yuklash
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Butun bobni bitta <strong>PDF</strong> fayl sifatida yoki alohida
              rasmlar (01.jpg, 02.jpg, 03.webp...) ko&apos;rinishida yuklang —
              tizim PDF sahifalarini avtomatik rasmlarga ajratib, tartib bilan
              joylaydi.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Manhuani tanlang *
              </label>
              <select
                required
                value={cSeriesId}
                onChange={(e) => setCSeriesId(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white"
              >
                {seriesList.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.title} (hozir {s.chapter_count} bob)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Bob raqami *
                </label>
                <input
                  type="number"
                  step="0.5"
                  required
                  value={cNum}
                  onChange={(e) => setCNum(e.target.value)}
                  placeholder="Masalan: 1"
                  className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Bob sarlavhasi (ixtiyoriy)
                </label>
                <input
                  type="text"
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="Masalan: Yakuniy jang"
                  className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Bob fayllari (PDF yoki bir nechta rasm tanlang) *
              </label>
              <input
                ref={chapterFileInputRef}
                type="file"
                accept="image/*,.pdf,application/pdf"
                multiple
                required
                onChange={(e) => {
                  setCFiles(e.target.files);
                  setChapterError("");
                  setChapterSuccess("");
                }}
                className="w-full rounded-xl border border-dashed border-slate-700 bg-[#0b0f19] p-4 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-400 file:px-3 file:py-1.5 file:text-xs file:font-extrabold file:text-slate-950"
              />
              {cFiles && cFiles.length > 0 && (() => {
                const list = Array.from(cFiles);
                const pdfCount = list.filter(isPdfFile).length;
                const imgCount = list.filter((f) => !isPdfFile(f) && isImageFile(f)).length;
                const totalMb = (
                  list.reduce((sum, f) => sum + f.size, 0) /
                  (1024 * 1024)
                ).toFixed(1);
                return (
                  <p className="mt-2 text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {pdfCount > 0 && imgCount > 0
                        ? `${pdfCount} ta PDF va ${imgCount} ta rasm tanlandi`
                        : pdfCount > 0
                        ? `${pdfCount} ta PDF fayl tanlandi (avtomatik sahifalarga ajratiladi)`
                        : `${imgCount} ta rasm tanlandi`}{" "}
                      • {totalMb} MB
                    </span>
                  </p>
                );
              })()}
            </div>
          </div>

          {chapterError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold text-rose-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{chapterError}</span>
            </div>
          )}

          {chapterSuccess && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-200 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{chapterSuccess}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={busyChapter}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-6 py-3 text-sm font-extrabold text-slate-950 hover:brightness-110 transition disabled:opacity-60"
          >
            <Upload className="w-4 h-4" />
            {busyChapter
              ? uploadProgress || "Yuklanmoqda..."
              : "Bobni joylash"}
          </button>
        </form>

        {/* Uploaded Chapters List */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#131926] overflow-hidden">
          <div className="border-b border-slate-800 px-5 py-4 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-white">
              Yuklangan boblar ({chaptersList.length})
            </h3>
            <span className="text-[11px] text-slate-400">
              Qayta yuklash uchun o&apos;chirish mumkin
            </span>
          </div>
          {chaptersList.length === 0 ? (
            <p className="p-5 text-xs text-slate-400">
              Tanlangan manhuada hozircha boblar yo&apos;q.
            </p>
          ) : (
            <div className="divide-y divide-slate-800/70 max-h-[480px] overflow-y-auto">
              {chaptersList.map((ch) => (
                <div
                  key={ch.id}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-800/30"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {ch.chapter_number}-bob
                      {ch.title ? ` — ${ch.title}` : ""}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {ch.views} marta ko&apos;rilgan
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteChapter(ch.id, ch.chapter_number)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition"
                    title="Bobni o'chirish"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    O&apos;chirish
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        </div>
      )}

      {/* TAB 3: USERS & PRO */}
      {tab === "users" && (
        <div className="space-y-6">
          {/* Pending PRO Requests */}
          <div className="rounded-2xl border border-amber-400/30 bg-[#131926] overflow-hidden">
            <div className="border-b border-slate-800 px-5 py-4 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-amber-300 flex items-center gap-2">
                <Crown className="w-4 h-4" />
                PRO obuna so&apos;rovlari ({proRequests.length})
              </h2>
            </div>
            {proRequests.length === 0 ? (
              <p className="p-6 text-xs text-slate-400">
                Hozircha yangi PRO so&apos;rovlari yo&apos;q.
              </p>
            ) : (
              <div className="divide-y divide-slate-800/70">
                {proRequests.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">
                        {r.user_name}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          ({r.user_email})
                        </span>
                      </p>
                      <p className="text-xs text-sky-300">Aloqa: {r.contact}</p>
                      {r.note && (
                        <p className="text-xs text-slate-400">Izoh: {r.note}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {r.status === "pending" ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleProAction(r.user_id, "grant_pro", r.id)
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-slate-950"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            30 kun PRO berish
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleProAction(r.user_id, "reject_request", r.id)
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 px-3 py-1.5 text-xs font-bold text-rose-300"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Rad etish
                          </button>
                        </>
                      ) : (
                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                            r.status === "approved"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {r.status === "approved" ? "Tasdiqlangan" : "Rad etilgan"}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* All Users Table */}
          <div className="rounded-2xl border border-slate-800 bg-[#131926] overflow-hidden">
            <div className="border-b border-slate-800 px-5 py-4">
              <h2 className="text-base font-extrabold text-white">
                Barcha foydalanuvchilar ({usersList.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-800 text-xs text-slate-400 bg-[#0d1320]">
                  <tr>
                    <th className="px-5 py-3">Foydalanuvchi</th>
                    <th className="px-5 py-3">Tarif</th>
                    <th className="px-5 py-3">Bugungi o&apos;qish</th>
                    <th className="px-5 py-3 text-right">Boshqaruv</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {usersList.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-800/30">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-white">{u.name}</p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        {u.is_pro ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/15 border border-amber-400/30 px-2.5 py-1 text-xs font-extrabold text-amber-300">
                            <Crown className="w-3.5 h-3.5" />
                            {u.role === "admin" ? "ADMIN / PRO" : "PRO"}
                          </span>
                        ) : (
                          <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300">
                            Bepul (7 bob/kun)
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-300">
                        {u.reads_today} bob
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {u.role !== "admin" &&
                          (u.is_pro ? (
                            <button
                              type="button"
                              onClick={() => handleProAction(u.id, "revoke_pro")}
                              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/20"
                            >
                              PRO o&apos;chirish
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleProAction(u.id, "grant_pro")}
                              className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                            >
                              <Crown className="w-3.5 h-3.5" />
                              30 kun PRO berish
                            </button>
                          ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SETTINGS */}
      {tab === "settings" && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-xl rounded-2xl border border-slate-800 bg-[#131926] p-6 space-y-4"
        >
          <h2 className="text-lg font-extrabold text-white">
            Sayt va PRO sozlamalari
          </h2>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              1 oylik PRO narxi (so&apos;m)
            </label>
            <input
              value={setProPrice}
              onChange={(e) => setSetProPrice(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Kunlik bepul bob limiti
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={setDailyLimit}
              onChange={(e) => setSetDailyLimit(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Reyting shkalasi (istalgan vaqt o&apos;zgartirish mumkin)
            </label>
            <select
              value={setRatingScale}
              onChange={(e) => setSetRatingScale(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white"
            >
              <option value="10">10 ballik (0.0 — 10.0)</option>
              <option value="5">5 ballik (0.0 — 5.0)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Telegram username (keyinroq qo&apos;shish uchun)
            </label>
            <input
              value={setTelegram}
              onChange={(e) => setSetTelegram(e.target.value)}
              placeholder="@mangabook_admin"
              className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">
              To&apos;lov kartasi (ixtiyoriy)
            </label>
            <input
              value={setCard}
              onChange={(e) => setSetCard(e.target.value)}
              placeholder="8600 **** **** ****"
              className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={busySettings}
            className="inline-flex items-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 px-5 py-2.5 text-sm font-extrabold text-slate-950"
          >
            <Save className="w-4 h-4" />
            {busySettings ? "Saqlanmoqda..." : "Saqlash"}
          </button>
        </form>
      )}
    </div>
  );
}
