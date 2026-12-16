import { NextResponse } from "next/server";
import { getDb, getTashkentDateString } from "@/lib/db";
import { getCurrentUser, isProActive } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }

  const db = getDb();
  const today = getTashkentDateString();

  const users = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.pro_until, u.created_at,
        (SELECT COUNT(*) FROM daily_reads dr WHERE dr.reader_key = 'user:' || u.id AND dr.read_date = ?) as reads_today
       FROM users u
       ORDER BY u.created_at DESC`
    )
    .all(today) as {
    id: number;
    name: string;
    email: string;
    role: string;
    pro_until: string | null;
    created_at: string;
    reads_today: number;
  }[];

  const proRequests = db
    .prepare(
      `SELECT pr.id, pr.user_id, pr.contact, pr.note, pr.status, pr.created_at, u.name as user_name, u.email as user_email
       FROM pro_requests pr
       JOIN users u ON u.id = pr.user_id
       ORDER BY pr.created_at DESC
       LIMIT 50`
    )
    .all();

  const stats = {
    totalSeries: (
      db.prepare("SELECT COUNT(*) as c FROM series").get() as { c: number }
    ).c,
    totalChapters: (
      db.prepare("SELECT COUNT(*) as c FROM chapters").get() as { c: number }
    ).c,
    totalUsers: users.length,
    activeProUsers: users.filter(
      (u) => u.role === "admin" || isProActive(u.pro_until)
    ).length,
    readsToday: (
      db
        .prepare("SELECT COUNT(*) as c FROM daily_reads WHERE read_date = ?")
        .get(today) as { c: number }
    ).c,
  };

  return NextResponse.json({
    users: users.map((u) => ({
      ...u,
      is_pro: u.role === "admin" || isProActive(u.pro_until),
    })),
    proRequests,
    stats,
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }

  const { userId, action, days, requestId } = await request.json();
  const db = getDb();

  if (action === "grant_pro") {
    const durationDays = Number(days) || 30;
    const until = new Date(
      Date.now() + durationDays * 24 * 3600 * 1000
    ).toISOString();
    db.prepare("UPDATE users SET pro_until = ? WHERE id = ?").run(
      until,
      Number(userId)
    );
    if (requestId) {
      db.prepare(
        "UPDATE pro_requests SET status = 'approved' WHERE id = ?"
      ).run(Number(requestId));
    }
    return NextResponse.json({ ok: true, pro_until: until });
  }

  if (action === "revoke_pro") {
    db.prepare("UPDATE users SET pro_until = NULL WHERE id = ?").run(
      Number(userId)
    );
    return NextResponse.json({ ok: true });
  }

  if (action === "reject_request" && requestId) {
    db.prepare("UPDATE pro_requests SET status = 'rejected' WHERE id = ?").run(
      Number(requestId)
    );
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Noto'g'ri amal" }, { status: 400 });
}
