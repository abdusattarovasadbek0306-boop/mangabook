import { NextResponse } from "next/server";
import { getDb, verifyPassword } from "@/lib/db";
import { createSession, SESSION_COOKIE, isProActive } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email va parolni kiriting" },
        { status: 400 }
      );
    }

    const db = getDb();
    const user = db
      .prepare(
        "SELECT id, name, email, password_hash, role, pro_until FROM users WHERE LOWER(email) = LOWER(?)"
      )
      .get(String(email).trim()) as
      | {
          id: number;
          name: string;
          email: string;
          password_hash: string;
          role: "user" | "admin";
          pro_until: string | null;
        }
      | undefined;

    if (!user || !verifyPassword(String(password), user.password_hash)) {
      return NextResponse.json(
        { error: "Email yoki parol noto'g'ri" },
        { status: 401 }
      );
    }

    const { token, expiresAt } = createSession(user.id);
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
