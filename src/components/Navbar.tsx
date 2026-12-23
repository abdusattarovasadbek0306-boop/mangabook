"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Search,
  Crown,
  Bookmark,
  ShieldCheck,
  LogOut,
  User,
  Menu,
  X,
  BookOpen,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "./AuthProvider";
import type { GenreItem } from "@/lib/types";

export function Navbar({ genres }: { genres: GenreItem[] }) {
  const { user, quota, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [genreMenuOpen, setGenreMenuOpen] = useState(false);
  const genreMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!genreMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        genreMenuRef.current &&
        !genreMenuRef.current.contains(e.target as Node)
      ) {
        setGenreMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGenreMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [genreMenuOpen]);

  // Hide global navbar inside vertical reader for full-screen immersion
  if (pathname && /^\/manga\/[^/]+\/[^/]+$/.test(pathname)) {
    return null;
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/catalog?q=${encodeURIComponent(q)}` : "/catalog");
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0b0f19]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <img
            src="/logo.jpg"
            alt="MANGABOOK"
            className="h-10 w-10 rounded-xl object-cover ring-1 ring-amber-400/40 group-hover:ring-sky-400 transition"
          />
          <div className="leading-none">
            <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
              MANGA
            </span>
            <span className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-sky-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              BOOK
            </span>
            <p className="text-[10px] font-medium text-slate-400 tracking-wider">
              MANHUA & MANHWA UZ
            </p>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-1">
          <Link
            href="/"
            className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
              pathname === "/"
                ? "bg-slate-800/80 text-white"
                : "text-slate-300 hover:text-white hover:bg-slate-800/40"
            }`}
          >
            Bosh sahifa
          </Link>
          <Link
            href="/catalog"
            className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
              pathname === "/catalog"
                ? "bg-slate-800/80 text-white"
                : "text-slate-300 hover:text-white hover:bg-slate-800/40"
            }`}
          >
            Katalog
          </Link>

          {/* Genres dropdown */}
          <div ref={genreMenuRef} className="relative">
            <button
              type="button"
              aria-expanded={genreMenuOpen}
              onClick={() => setGenreMenuOpen((v) => !v)}
              className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/40 transition"
            >
              Janrlar
              <ChevronDown
                className={`w-4 h-4 opacity-70 transition-transform ${
                  genreMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {genreMenuOpen && (
              <div className="absolute left-0 top-full pt-1.5 w-72">
                <div className="rounded-2xl border border-slate-800 bg-[#111827] p-3 shadow-2xl grid grid-cols-2 gap-1.5">
                  {genres.map((g) => (
                    <Link
                      key={g.slug}
                      href={`/genre/${g.slug}`}
                      onClick={() => setGenreMenuOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-sky-500/15 hover:text-sky-300 transition"
                    >
                      <span>{g.name}</span>
                      <span className="text-[10px] text-slate-500">
                        {g.count ?? 0}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/bookmarks"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
              pathname === "/bookmarks"
                ? "bg-slate-800/80 text-white"
                : "text-slate-300 hover:text-white hover:bg-slate-800/40"
            }`}
          >
            <Bookmark className="w-4 h-4 text-sky-400" />
            Sevimlilar
          </Link>

          <Link
            href="/pro"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-amber-300 hover:bg-amber-500/10 transition"
          >
            <Crown className="w-4 h-4 text-amber-400" />
            PRO
          </Link>

          {user?.role === "admin" && (
            <Link
              href="/admin"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
                pathname === "/admin"
                  ? "bg-purple-500/20 text-purple-300"
                  : "text-purple-400 hover:bg-purple-500/10"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Admin
            </Link>
          )}
        </nav>

        {/* Search + Quota + User */}
        <div className="flex items-center gap-2.5">
          <form onSubmit={handleSearch} className="hidden md:flex relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Manhua qidirish..."
              className="w-48 xl:w-60 rounded-xl border border-slate-800 bg-[#131926] pl-9 pr-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none transition"
            />
          </form>

          {/* Daily Limit / PRO Pill */}
          {quota ? (
            <Link
              href="/pro"
              title={
                quota.is_pro
                  ? "PRO obuna faol — kuniga cheksiz boblar!"
                  : `Bugun ${quota.used_today}/${quota.daily_limit} bepul bob o'qildi`
              }
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition ${
                quota.is_pro
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                  : quota.remaining === 0
                  ? "border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                  : "border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20"
              }`}
            >
              {quota.is_pro ? (
                <>
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>PRO ∞</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>
                    {quota.used_today}/{quota.daily_limit} bob
                  </span>
                </>
              )}
            </Link>
          ) : (
            <div
              aria-hidden="true"
              className="hidden sm:inline-flex h-[30px] w-[86px] rounded-xl bg-slate-800/40"
            />
          )}

          {/* User Account */}
          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href={user.role === "admin" ? "/admin" : "/pro"}
                className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#131926] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-700 transition"
              >
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-purple-600 text-[11px] font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {user.name}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                title="Chiqish"
                className="rounded-xl border border-slate-800 bg-[#131926] p-2 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-lg shadow-sky-500/20 hover:brightness-110 transition"
            >
              <User className="w-4 h-4" />
              <span>Kirish</span>
            </Link>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden rounded-xl border border-slate-800 bg-[#131926] p-2 text-slate-300"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-800 bg-[#0d1320] px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Manhua qidirish..."
              className="w-full rounded-xl border border-slate-800 bg-[#131926] pl-9 pr-3 py-2 text-sm text-white"
            />
          </form>
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-[#131926] px-3 py-2 text-sm font-medium text-slate-200"
            >
              Bosh sahifa
            </Link>
            <Link
              href="/catalog"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-[#131926] px-3 py-2 text-sm font-medium text-slate-200"
            >
              Katalog
            </Link>
            <Link
              href="/bookmarks"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-[#131926] px-3 py-2 text-sm font-medium text-slate-200"
            >
              Sevimlilar
            </Link>
            <Link
              href="/pro"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-amber-500/15 border border-amber-500/30 px-3 py-2 text-sm font-semibold text-amber-300"
            >
              PRO Obuna (20 ming)
            </Link>
            {user?.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="col-span-2 rounded-xl bg-purple-500/15 border border-purple-500/30 px-3 py-2 text-sm font-semibold text-purple-300"
              >
                Admin Panel
              </Link>
            )}
          </div>
          <div className="pt-2 border-t border-slate-800/80">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Janrlar
            </p>
            <div className="flex flex-wrap gap-1.5">
              {genres.map((g) => (
                <Link
                  key={g.slug}
                  href={`/genre/${g.slug}`}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-slate-800/70 px-2.5 py-1 text-xs text-slate-300"
                >
                  {g.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
