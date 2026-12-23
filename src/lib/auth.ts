import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb, getSettings as getSqliteSettings } from "./db";
import {
  isSupabaseConfigured,
  getSupabase,
  ensureSupabaseSeeded,
} from "./supabase";

export const SESSION_COOKIE = "mb_session";
export const GUEST_COOKIE = "mb_guest";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: "user" | "admin";
  pro_until: string | null;
  is_pro: boolean;
}

export function isProActive(proUntil: string | null | undefined): boolean {
  if (!proUntil) return false;
  return new Date(proUntil).getTime() > Date.now();
}

let cachedSettings: { data: Record<string, string>; expiresAt: number } | null =
  null;

export function clearSettingsCache(): void {
  cachedSettings = null;
}

export async function getSettingsAsync(): Promise<Record<string, string>> {
  if (isSupabaseConfigured()) {
    if (cachedSettings && cachedSettings.expiresAt > Date.now()) {
      return cachedSettings.data;
    }
    await ensureSupabaseSeeded();
    const sb = getSupabase();
    const { data } = await sb.from("settings").select("key, value");
    const map: Record<string, string> = {};
    for (const r of data || []) map[r.key] = r.value;
    cachedSettings = { data: map, expiresAt: Date.now() + 30_000 };
    return map;
  }
  return getSqliteSettings();
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  if (isSupabaseConfigured()) {
    await ensureSupabaseSeeded();
    const sb = getSupabase();
    const { data: session } = await sb
      .from("sessions")
      .select("token, user_id, expires_at")
      .eq("token", token)
      .maybeSingle();

    if (!session) return null;
    if (new Date(session.expires_at).getTime() <= Date.now()) {
      await sb.from("sessions").delete().eq("token", token);
      return null;
    }

    const { data: u } = await sb
      .from("users")
      .select("id, name, email, role, pro_until")
      .eq("id", session.user_id)
      .maybeSingle();

    if (!u) return null;
    return {
      id: Number(u.id),
      name: String(u.name),
      email: String(u.email),
      role: u.role as "user" | "admin",
      pro_until: u.pro_until ?? null,
      is_pro: u.role === "admin" || isProActive(u.pro_until),
    };
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.role, u.pro_until, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token) as
    | {
        id: number;
        name: string;
        email: string;
        role: "user" | "admin";
        pro_until: string | null;
        expires_at: string;
      }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    pro_until: row.pro_until,
    is_pro: row.role === "admin" || isProActive(row.pro_until),
  };
}

export async function createSession(
  userId: number
): Promise<{ token: string; expiresAt: Date }> {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000);

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    await sb.from("sessions").insert({
      token,
      user_id: userId,
      expires_at: expiresAt.toISOString(),
    });
    return { token, expiresAt };
  }

  const db = getDb();
  db.prepare(
    "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)"
  ).run(token, userId, expiresAt.toISOString());
  return { token, expiresAt };
}

export async function deleteSession(token: string) {
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    await sb.from("sessions").delete().eq("token", token);
    return;
  }
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export async function getOrCreateGuestKey(): Promise<{
  guestId: string;
  isNew: boolean;
}> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(GUEST_COOKIE)?.value;
  if (existing && existing.length >= 16) {
    return { guestId: existing, isNew: false };
  }
  return { guestId: crypto.randomBytes(16).toString("hex"), isNew: true };
}
