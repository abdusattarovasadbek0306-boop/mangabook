import { NextResponse } from "next/server";
import { getDb, hashPassword } from "@/lib/db";
import { createSession, SESSION_COOKIE } from "@/lib/auth";
import {
  isSupabaseConfigured,
  getSupabase,
  ensureSupabaseSeeded,
} from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const { name, email, password } = await request.json();
    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPassword = String(password || "");

    if (cleanName.length < 2) {
      return NextResponse.json(
        { error: "Ism kamida 2 ta harfdan iborat bo'lishi kerak" },
        { status: 400 }
      );
    }
    if (!cleanEmail.includes("@")) {
      return NextResponse.json(
        { error: "To'g'ri email manzil kiriting" },
        { status: 400 }
      );
    }
    if (cleanPassword.length < 6) {
      return NextResponse.json(
        { error: "Parol kamida 6 ta belgidan iborat bo'lishi kerak" },
        { status: 400 }
      );
    }

    let userId: number;
    if (isSupabaseConfigured()) {
      await ensureSupabaseSeeded();
      const sb = getSupabase();
      const { data: exists } = await sb
        .from("users")
        .select("id")
        .ilike("email", cleanEmail)
        .maybeSingle();
      if (exists) {
        return NextResponse.json(
          { error: "Bu email allaqachon ro'yxatdan o'tgan" },
          { status: 409 }
        );
      }
      const { data: created, error } = await sb
        .from("users")
        .insert({
          name: cleanName,
          email: cleanEmail,
          password_hash: hashPassword(cleanPassword),
          role: "user",
        })
        .select("id")
        .single();
      if (error || !created) {
        return NextResponse.json(
          { error: "Ro'yxatdan o'tishda xatolik" },
          { status: 500 }
        );
      }
      userId = Number(created.id);
    } else {
      const db = getDb();
      const exists = db
        .prepare("SELECT id FROM users WHERE LOWER(email) = ?")
        .get(cleanEmail);
      if (exists) {
        return NextResponse.json(
          { error: "Bu email allaqachon ro'yxatdan o'tgan" },
          { status: 409 }
        );
      }
      const resDb = db
        .prepare(
          "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'user')"
        )
        .run(cleanName, cleanEmail, hashPassword(cleanPassword));
      userId = Number(resDb.lastInsertRowid);
    }

    const { token, expiresAt } = await createSession(userId);
    const res = NextResponse.json({
      user: {
        id: userId,
        name: cleanName,
        email: cleanEmail,
        role: "user",
        pro_until: null,
        is_pro: false,
      },
    });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      expires: expiresAt,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Ro'yxatdan o'tishda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}
