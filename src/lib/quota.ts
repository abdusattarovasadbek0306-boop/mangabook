import {
  getDb,
  getSettings,
  getTashkentDateString,
  getSecondsUntilTashkentMidnight,
} from "./db";
import type { AuthUser } from "./auth";

export interface QuotaStatus {
  is_pro: boolean;
  daily_limit: number;
  used_today: number;
  remaining: number; // -1 for unlimited
  read_chapter_ids_today: number[];
  reset_in_seconds: number;
  date_tashkent: string;
}

export function getDailyFreeLimit(): number {
  const settings = getSettings();
  const parsed = parseInt(settings.daily_free_limit || "7", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 7;
}

export function buildReaderKey(user: AuthUser | null, guestId: string): string {
  return user ? `user:${user.id}` : `guest:${guestId}`;
}

export function getQuotaStatus(
  user: AuthUser | null,
  guestId: string
): QuotaStatus {
  const db = getDb();
  const dailyLimit = getDailyFreeLimit();
  const today = getTashkentDateString();
  const readerKey = buildReaderKey(user, guestId);

  const rows = db
    .prepare(
      "SELECT chapter_id FROM daily_reads WHERE reader_key = ? AND read_date = ?"
    )
    .all(readerKey, today) as { chapter_id: number }[];

  const readIds = rows.map((r) => r.chapter_id);
  const used = readIds.length;
  const isPro = Boolean(user?.is_pro);

  return {
    is_pro: isPro,
    daily_limit: dailyLimit,
    used_today: used,
    remaining: isPro ? -1 : Math.max(0, dailyLimit - used),
    read_chapter_ids_today: readIds,
    reset_in_seconds: getSecondsUntilTashkentMidnight(),
    date_tashkent: today,
  };
}

export function checkAndRecordChapterRead(
  user: AuthUser | null,
  guestId: string,
  chapterId: number
): { allowed: boolean; quota: QuotaStatus; newlyConsumed: boolean } {
  const db = getDb();
  const status = getQuotaStatus(user, guestId);

  if (status.is_pro) {
    return { allowed: true, quota: status, newlyConsumed: false };
  }

  // Already read this exact chapter today -> free re-read, does not consume quota again
  if (status.read_chapter_ids_today.includes(chapterId)) {
    return { allowed: true, quota: status, newlyConsumed: false };
  }

  if (status.used_today >= status.daily_limit) {
    return { allowed: false, quota: status, newlyConsumed: false };
  }

  const readerKey = buildReaderKey(user, guestId);
  db.prepare(
    "INSERT OR IGNORE INTO daily_reads (reader_key, chapter_id, read_date) VALUES (?, ?, ?)"
  ).run(readerKey, chapterId, status.date_tashkent);

  const updated = getQuotaStatus(user, guestId);
  return { allowed: true, quota: updated, newlyConsumed: true };
}
