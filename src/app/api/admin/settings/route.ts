import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  clearSettingsCache,
  getCurrentUser,
  getSettingsAsync,
} from "@/lib/auth";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }
  return NextResponse.json({ settings: await getSettingsAsync() });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }

  const body = await request.json();
  const allowedKeys = [
    "site_name",
    "pro_price",
    "daily_free_limit",
    "rating_scale",
    "telegram_username",
    "payment_card",
  ];

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const rows = allowedKeys
      .filter((k) => body[k] !== undefined)
      .map((key) => ({ key, value: String(body[key]).trim() }));
    if (rows.length > 0) {
      await sb.from("settings").upsert(rows, { onConflict: "key" });
      clearSettingsCache();
    }
    return NextResponse.json({ ok: true, settings: await getSettingsAsync() });
  }

  const db = getDb();
  const upsert = db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
  );
  for (const key of allowedKeys) {
    if (body[key] !== undefined) {
      upsert.run(key, String(body[key]).trim());
    }
  }

  return NextResponse.json({ ok: true, settings: await getSettingsAsync() });
}
