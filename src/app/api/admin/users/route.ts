import { NextResponse } from "next/server";
import { getDb, getTashkentDateString } from "@/lib/db";
import { getCurrentUser, isProActive } from "@/lib/auth";
import { isSupabaseConfigured, getSupabase } from "@/lib/supabase";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Faqat admin uchun" }, { status: 403 });
  }

  const today = getTashkentDateString();

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const [
      { data: userRows },
      { data: todayReads },
      { data: proReqs },
      { count: totalSeries },
      { count: totalChapters },
    ] = await Promise.all([
      sb
        .from("users")
        .select("id, name, email, role, pro_until, created_at")
        .order("created_at", { ascending: false }),
      sb
        .from("daily_reads")
        .select("reader_key")
        .eq("read_date", today),
      sb
        .from("pro_requests")
        .select("id, user_id, contact, note, status, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      sb.from("series").select("*", { count: "exact", head: true }),
      sb.from("chapters").select("*", { count: "exact", head: true }),
    ]);

    const readsByKey = new Map<string, number>();
    for (const r of todayReads || []) {
      const k = String(r.reader_key);
      readsByKey.set(k, (readsByKey.get(k) || 0) + 1);
    }

    const userMap = new Map<number, { name: string; email: string }>();
    const users = (userRows || []).map((u) => {
      const id = Number(u.id);
      userMap.set(id, { name: String(u.name), email: String(u.email) });
      return {
        id,
        name: String(u.name),
        email: String(u.email),
        role: String(u.role),
        pro_until: u.pro_until ?? null,
        created_at: String(u.created_at),
        reads_today: readsByKey.get(`user:${id}`) || 0,
        is_pro: u.role === "admin" || isProActive(u.pro_until),
      };
    });

    const proRequests = (proReqs || []).map((pr) => {
      const u = userMap.get(Number(pr.user_id));
      return {
        id: Number(pr.id),
        user_id: Number(pr.user_id),
        contact: String(pr.contact),
        note: String(pr.note || ""),
        status: String(pr.status),
        created_at: String(pr.created_at),
        user_name: u?.name || "Foydalanuvchi",
        user_email: u?.email || "",
      };
    });

    return NextResponse.json({
      users,
      proRequests,
      stats: {
        totalSeries: totalSeries ?? 0,
        totalChapters: totalChapters ?? 0,
        totalUsers: users.length,
        activeProUsers: users.filter((u) => u.is_pro).length,
        readsToday: (todayReads || []).length,
      },
    });
  }

  const db = getDb();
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

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    if (action === "grant_pro") {
      const durationDays = Number(days) || 30;
      const until = new Date(
        Date.now() + durationDays * 24 * 3600 * 1000
      ).toISOString();
      await sb
        .from("users")
        .update({ pro_until: until })
        .eq("id", Number(userId));
      if (requestId) {
        await sb
          .from("pro_requests")
          .update({ status: "approved" })
          .eq("id", Number(requestId));
      }
      return NextResponse.json({ ok: true, pro_until: until });
    }
    if (action === "revoke_pro") {
      await sb
        .from("users")
        .update({ pro_until: null })
        .eq("id", Number(userId));
      return NextResponse.json({ ok: true });
    }
    if (action === "reject_request" && requestId) {
      await sb
        .from("pro_requests")
        .update({ status: "rejected" })
        .eq("id", Number(requestId));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Noto'g'ri amal" }, { status: 400 });
  }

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
