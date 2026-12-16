"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { LogIn, UserPlus, Crown, ShieldCheck, User } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function AuthPage() {
  const router = useRouter();
  const { refresh } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login" ? { email, password } : { name, email, password }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Xatolik yuz berdi");
        return;
      }
      await refresh();
      router.push(data.user?.role === "admin" ? "/admin" : "/");
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPassword: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, password: demoPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        await refresh();
        router.push(data.user?.role === "admin" ? "/admin" : "/");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl border border-slate-800 bg-[#131926] p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <img
            src="/logo.jpg"
            alt="MANGABOOK"
            className="mx-auto h-16 w-16 rounded-2xl object-cover ring-2 ring-amber-400/40"
          />
          <h1 className="text-2xl font-extrabold text-white">
            {mode === "login" ? "Hisobga kirish" : "Ro'yxatdan o'tish"}
          </h1>
          <p className="text-xs text-slate-400">
            Bepul: kuniga 7 bob • PRO: 20 000 so&apos;m/oy (cheksiz)
          </p>
        </div>

        {/* Toggle tabs */}
        <div className="grid grid-cols-2 rounded-xl bg-[#0b0f19] p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              mode === "login"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Kirish
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError("");
            }}
            className={`rounded-lg py-2 text-xs font-bold transition ${
              mode === "register"
                ? "bg-sky-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Ro&apos;yxatdan o&apos;tish
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Ismingiz
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Masalan: Azizbek"
                className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Parol
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kamida 6 ta belgi"
              className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 py-3 text-sm font-bold text-white hover:brightness-110 transition disabled:opacity-60"
          >
            {mode === "login" ? (
              <>
                <LogIn className="w-4 h-4" />
                Kirish
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                Hisob yaratish
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Test Accounts */}
        <div className="pt-4 border-t border-slate-800 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center">
            Tezkor sinab ko&apos;rish (Demo akkauntlar)
          </p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => quickLogin("user@mangabook.uz", "user123")}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-xs hover:border-sky-500/50 transition"
            >
              <span className="inline-flex items-center gap-2 font-semibold text-slate-200">
                <User className="w-4 h-4 text-sky-400" />
                Oddiy o&apos;quvchi (Kuniga 7 bob)
              </span>
              <span className="text-slate-500">user@mangabook.uz</span>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => quickLogin("pro@mangabook.uz", "pro123")}
              className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 text-xs hover:border-amber-400/60 transition"
            >
              <span className="inline-flex items-center gap-2 font-semibold text-amber-300">
                <Crown className="w-4 h-4 text-amber-400" />
                PRO obunachi (Cheksiz)
              </span>
              <span className="text-slate-500">pro@mangabook.uz</span>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => quickLogin("admin@mangabook.uz", "admin123")}
              className="flex items-center justify-between rounded-xl border border-purple-500/30 bg-purple-500/5 px-3.5 py-2.5 text-xs hover:border-purple-400/60 transition"
            >
              <span className="inline-flex items-center gap-2 font-semibold text-purple-300">
                <ShieldCheck className="w-4 h-4 text-purple-400" />
                Admin (Kontent & PRO boshqaruvi)
              </span>
              <span className="text-slate-500">admin@mangabook.uz</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
