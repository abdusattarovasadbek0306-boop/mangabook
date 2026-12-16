import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";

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

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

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

export function createSession(userId: number): { token: string; expiresAt: Date } {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000);
  db.prepare(
    "INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)"
  ).run(token, userId, expiresAt.toISOString());
  return { token, expiresAt };
}

export function deleteSession(token: string) {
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
