import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getUserBookmarks } from "@/lib/queries";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Kirish talab qilinadi" }, { status: 401 });
  }
  return NextResponse.json({ bookmarks: await getUserBookmarks(user.id) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sevimlilarga qo'shish uchun tizimga kiring" },
      { status: 401 }
    );
  }
  const { seriesId } = await request.json();
  const id = Number(seriesId);
  if (!Number.isFinite(id)) {
    return NextResponse.json({ error: "Noto'g'ri ID" }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data: exists } = await sb
      .from("bookmarks")
      .select("series_id")
      .eq("user_id", user.id)
      .eq("series_id", id)
      .maybeSingle();

    if (exists) {
      await sb
        .from("bookmarks")
        .delete()
        .eq("user_id", user.id)
        .eq("series_id", id);
      return NextResponse.json({ bookmarked: false });
    } else {
      await sb
        .from("bookmarks")
        .upsert(
          { user_id: user.id, series_id: id },
          { onConflict: "user_id,series_id", ignoreDuplicates: true }
        );
      return NextResponse.json({ bookmarked: true });
    }
  }

  const db = getDb();
  const exists = db
    .prepare("SELECT 1 FROM bookmarks WHERE user_id = ? AND series_id = ?")
    .get(user.id, id);

  if (exists) {
    db.prepare(
      "DELETE FROM bookmarks WHERE user_id = ? AND series_id = ?"
    ).run(user.id, id);
    return NextResponse.json({ bookmarked: false });
  } else {
    db.prepare(
      "INSERT OR IGNORE INTO bookmarks (user_id, series_id) VALUES (?, ?)"
    ).run(user.id, id);
    return NextResponse.json({ bookmarked: true });
  }
}
