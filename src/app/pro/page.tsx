"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Crown,
  Check,
  Infinity as InfinityIcon,
  Zap,
  ShieldCheck,
  Send,
  BookOpen,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";

export default function ProPage() {
  const { user, quota, settings } = useAuth();
  const [contact, setContact] = useState("");
  const [note, setNote] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [sending, setSending] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg("");
    setErrorMsg("");
    setSending(true);
    try {
      const res = await fetch("/api/pro-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact, note }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Xatolik yuz berdi");
        return;
      }
      setStatusMsg(data.message);
      setContact("");
      setNote("");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-10">
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 border border-amber-400/30 px-3.5 py-1 text-xs font-extrabold text-amber-300">
          <Crown className="w-4 h-4" />
          MANGABOOK PRO OBUNA
        </div>
        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
          Sevimli manhualaringizni{" "}
          <span className="bg-gradient-to-r from-amber-300 to-yellow-500 bg-clip-text text-transparent">
            cheklovsiz
          </span>{" "}
          o&apos;qing
        </h1>
        <p className="text-sm sm:text-base text-slate-400">
          Bepul tarifda kuniga {settings.daily_free_limit} ta bob, PRO tarifda esa
          oyiga atigi <strong className="text-white">{settings.pro_price} so&apos;m</strong>{" "}
          evaziga kuniga cheksiz boblar!
        </p>
      </div>

      {/* Active PRO Banner if user already has PRO */}
      {user?.is_pro && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Crown className="w-8 h-8 text-amber-400 shrink-0" />
            <div>
              <p className="font-extrabold text-amber-200">
                Sizda PRO obuna faol!
              </p>
              <p className="text-xs text-slate-300">
                {user.pro_until
                  ? `Amal qilish muddati: ${new Date(
                      user.pro_until
                    ).toLocaleDateString("uz-UZ")} gacha`
                  : "Cheksiz admin ruxsati"}
              </p>
            </div>
          </div>
          <Link
            href="/catalog"
            className="rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-extrabold text-slate-950"
          >
            O&apos;qishni davom ettirish
          </Link>
        </div>
      )}

      {/* Plans Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Free Plan */}
        <div className="rounded-3xl border border-slate-800 bg-[#131926] p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-lg font-extrabold text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-sky-400" />
                Bepul (Oddiy)
              </span>
              <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-300">
                Hozirgi limit: {quota ? `${quota.used_today}/${quota.daily_limit}` : "0/7"}
              </span>
            </div>
            <div>
              <span className="text-4xl font-extrabold text-white">0</span>
              <span className="text-sm text-slate-400 ml-1.5">so&apos;m / oy</span>
            </div>
            <ul className="space-y-3 text-sm text-slate-300 pt-2">
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-sky-400 shrink-0" />
                Kuniga <strong>{settings.daily_free_limit} ta bepul bob</strong>{" "}
                o&apos;qish
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-sky-400 shrink-0" />
                Har kuni yarim tunda (00:00) limit avtomatik yangilanadi
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-sky-400 shrink-0" />
                Sevimlilar ro&apos;yxati va izohlar
              </li>
            </ul>
          </div>
          <Link
            href="/catalog"
            className="w-full text-center rounded-xl border border-slate-700 bg-[#0b0f19] py-3 text-sm font-bold text-slate-200 hover:bg-slate-800 transition"
          >
            Bepul o&apos;qish
          </Link>
        </div>

        {/* PRO Plan */}
        <div className="relative overflow-hidden rounded-3xl border-2 border-amber-400/60 bg-gradient-to-b from-[#1a1f36] to-[#111626] p-7 flex flex-col justify-between space-y-6 shadow-2xl shadow-amber-500/10">
          <div className="absolute top-4 right-4 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-slate-950">
            ENG OMMABOP
          </div>
          <div className="space-y-4">
            <span className="text-lg font-extrabold text-amber-300 flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-400" />
              MANGABOOK PRO
            </span>
            <div>
              <span className="text-4xl font-extrabold text-white">
                {settings.pro_price}
              </span>
              <span className="text-sm text-slate-300 ml-1.5">
                so&apos;m / 1 oy (30 kun)
              </span>
            </div>
            <ul className="space-y-3 text-sm text-slate-200 pt-2">
              <li className="flex items-center gap-2.5">
                <InfinityIcon className="w-4 h-4 text-amber-400 shrink-0" />
                Kuniga <strong>CHEKSIZ boblar</strong> (7 bob cheklovi olib tashlanadi)
              </li>
              <li className="flex items-center gap-2.5">
                <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                Reklamasiz va maksimal tezlikda mutolaa
              </li>
              <li className="flex items-center gap-2.5">
                <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                Profil va izohlarda oltin <strong>PRO</strong> nishoni
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                Tarjima jamoamizni qo&apos;llab-quvvatlash
              </li>
            </ul>
          </div>

          <a
            href="#pro-request-form"
            className="w-full text-center rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110 transition"
          >
            PRO Obunani faollashtirish
          </a>
        </div>
      </div>

      {/* PRO Activation Form */}
      <section
        id="pro-request-form"
        className="rounded-3xl border border-slate-800 bg-[#131926] p-6 sm:p-8 space-y-5"
      >
        <div>
          <h2 className="text-xl font-extrabold text-white">
            PRO obuna uchun so&apos;rov yuborish
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {settings.telegram_username ? (
              <>
                To&apos;lov va tezkor ulash uchun Telegram:{" "}
                <a
                  href={`https://t.me/${settings.telegram_username.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-sky-400 hover:underline"
                >
                  @{settings.telegram_username.replace(/^@/, "")}
                </a>
                . Shuningdek quyida so&apos;rov qoldirishingiz mumkin.
              </>
            ) : (
              "Quyida aloqa ma'lumotingizni qoldiring — Admin paneldan 1 bosishda 30 kunlik PRO obunangiz yoqiladi (Telegram bog'lanish keyinroq Admin sozlamalaridan qo'shiladi)."
            )}
          </p>
        </div>

        {!user ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0b0f19] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-300">
              PRO obuna ulash uchun avval hisobingizga kiring yoki ro&apos;yxatdan
              o&apos;ting.
            </p>
            <Link
              href="/auth"
              className="shrink-0 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950"
            >
              Kirish / Ro&apos;yxatdan o&apos;tish
            </Link>
          </div>
        ) : (
          <form onSubmit={handleRequest} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Telegram username yoki telefon raqamingiz *
              </label>
              <input
                type="text"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="@username yoki +998 90 123 45 67"
                className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Qo&apos;shimcha izoh (ixtiyoriy)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Masalan: 1 oylik PRO (20 000 so'm)"
                className="w-full rounded-xl border border-slate-800 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p className="sm:col-span-2 text-xs font-semibold text-rose-400">
                {errorMsg}
              </p>
            )}
            {statusMsg && (
              <div className="sm:col-span-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-300">
                {statusMsg}
              </div>
            )}

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 px-6 py-3 text-sm font-extrabold text-slate-950 transition disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                {sending ? "Yuborilmoqda..." : "PRO so'rov yuborish"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
