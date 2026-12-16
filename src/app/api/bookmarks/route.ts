import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getUserBookmarks } from "@/lib/queries";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Kirish talab qilinadi" }, { status: 401 });
  }
  return NextResponse.json({ bookmarks: getUserBookmarks(user.id) });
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
