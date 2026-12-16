import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "PRO so'rov yuborish uchun avval hisobingizga kiring" },
      { status: 401 }
    );
  }
  const { contact, note } = await request.json();
  const cleanContact = String(contact || "").trim();
  if (cleanContact.length < 3) {
    return NextResponse.json(
      { error: "Telegram username yoki telefon raqamingizni kiriting" },
      { status: 400 }
    );
  }

  const db = getDb();
  db.prepare(
    "INSERT INTO pro_requests (user_id, contact, note, status) VALUES (?, ?, ?, 'pending')"
  ).run(user.id, cleanContact.slice(0, 120), String(note || "").slice(0, 400));

  return NextResponse.json({
    ok: true,
    message:
      "So'rovingiz qabul qilindi! Admin tasdiqlashi bilan PRO obunangiz avtomatik yoqiladi.",
  });
}
