import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Izoh qoldirish uchun tizimga kiring" },
      { status: 401 }
    );
  }
  const { seriesId, content } = await request.json();
  const clean = String(content || "").trim();
  if (!seriesId || clean.length < 2) {
    return NextResponse.json(
      { error: "Izoh kamida 2 ta belgidan iborat bo'lishi kerak" },
      { status: 400 }
    );
  }

  const db = getDb();
  const res = db
    .prepare(
      "INSERT INTO comments (user_id, series_id, content) VALUES (?, ?, ?)"
    )
    .run(user.id, Number(seriesId), clean.slice(0, 1000));

  return NextResponse.json({
    comment: {
      id: Number(res.lastInsertRowid),
      content: clean.slice(0, 1000),
      created_at: new Date().toISOString(),
      user_name: user.name,
      user_is_pro: user.is_pro,
      user_role: user.role,
    },
  });
}
