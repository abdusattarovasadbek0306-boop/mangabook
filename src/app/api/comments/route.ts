import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Izoh qoldirish uchun tizimga kiring" },
      { status: 401 }
    );
  }
  const { seriesId, content } = await request.json();
  const clean = String(content || "").trim().slice(0, 1000);
  if (!seriesId || clean.length < 2) {
    return NextResponse.json(
      { error: "Izoh kamida 2 ta belgidan iborat bo'lishi kerak" },
      { status: 400 }
    );
  }

  let commentId = 0;
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data } = await sb
      .from("comments")
      .insert({
        user_id: user.id,
        series_id: Number(seriesId),
        content: clean,
      })
      .select("id")
      .single();
    commentId = Number(data?.id || Date.now());
  } else {
    const db = getDb();
    const res = db
      .prepare(
        "INSERT INTO comments (user_id, series_id, content) VALUES (?, ?, ?)"
      )
      .run(user.id, Number(seriesId), clean);
    commentId = Number(res.lastInsertRowid);
  }

  return NextResponse.json({
    comment: {
      id: commentId,
      content: clean,
      created_at: new Date().toISOString(),
      user_name: user.name,
      user_is_pro: user.is_pro,
      user_role: user.role,
    },
  });
}
