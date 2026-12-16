import { NextResponse } from "next/server";
import { getDb, verifyPassword } from "@/lib/db";
import { createSession, SESSION_COOKIE, isProActive } from "@/lib/auth";
import {
  isSupabaseConfigured,
  getSupabase,
  ensureSupabaseSeeded,
} from "@/lib/supabase";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email va parolni kiriting" },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).trim().toLowerCase();
    let user:
      | {
          id: number;
          name: string;
          email: string;
          password_hash: string;
          role: "user" | "admin";
          pro_until: string | null;
        }
      | undefined;

    if (isSupabaseConfigured()) {
      await ensureSupabaseSeeded();
      const sb = getSupabase();
      const { data } = await sb
        .from("users")
        .select("id, name, email, password_hash, role, pro_until")
        .ilike("email", cleanEmail)
        .maybeSingle();
      if (data) {
        user = {
          id: Number(data.id),
          name: String(data.name),
          email: String(data.email),
          password_hash: String(data.password_hash),
          role: data.role as "user" | "admin",
          pro_until: data.pro_until ?? null,
        };
      }
    } else {
      const db = getDb();
      user = db
        .prepare(
          "SELECT id, name, email, password_hash, role, pro_until FROM users WHERE LOWER(email) = LOWER(?)"
        )
        .get(cleanEmail) as typeof user;
    }

    if (!user || !verifyPassword(String(password), user.password_hash)) {
      return NextResponse.json(
        { error: "Email yoki parol noto'g'ri" },
        { status: 401 }
      );
    }

    const { token, expiresAt } = await createSession(user.id);
    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        pro_until: user.pro_until,
        is_pro: user.role === "admin" || isProActive(user.pro_until),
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
      { error: "Kirishda xatolik yuz berdi" },
      { status: 500 }
    );
  }
}
