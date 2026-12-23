import {
  getDb,
  getTashkentDateString,
  getSecondsUntilTashkentMidnight,
} from "./db";
import { getSettingsAsync, type AuthUser } from "./auth";
import { isSupabaseConfigured, getSupabase } from "./supabase";

export interface QuotaStatus {
  is_pro: boolean;
  daily_limit: number;
  used_today: number;
  remaining: number; // -1 for unlimited
  read_chapter_ids_today: number[];
  reset_in_seconds: number;
  date_tashkent: string;
}

export async function getDailyFreeLimit(): Promise<number> {
  const settings = await getSettingsAsync();
  const parsed = parseInt(settings.daily_free_limit || "7", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 7;
}

export function buildReaderKey(user: AuthUser | null, guestId: string): string {
  return user ? `user:${user.id}` : `guest:${guestId}`;
}

export async function getQuotaStatus(
  user: AuthUser | null,
  guestId: string,
  dailyLimitOverride?: number
): Promise<QuotaStatus> {
  const dailyLimit =
    dailyLimitOverride && Number.isFinite(dailyLimitOverride) && dailyLimitOverride > 0
      ? dailyLimitOverride
      : await getDailyFreeLimit();
  const today = getTashkentDateString();
  const isPro = Boolean(user?.is_pro);

  // PRO users have unlimited reads — no need to query daily_reads table at all
  if (isPro) {
    return {
      is_pro: true,
      daily_limit: dailyLimit,
      used_today: 0,
      remaining: -1,
      read_chapter_ids_today: [],
      reset_in_seconds: getSecondsUntilTashkentMidnight(),
      date_tashkent: today,
    };
  }

  const readerKey = buildReaderKey(user, guestId);
  let readIds: number[] = [];

  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    const { data } = await sb
      .from("daily_reads")
      .select("chapter_id")
      .eq("reader_key", readerKey)
      .eq("read_date", today);
    readIds = (data || []).map((r) => Number(r.chapter_id));
  } else {
    const db = getDb();
    const rows = db
      .prepare(
        "SELECT chapter_id FROM daily_reads WHERE reader_key = ? AND read_date = ?"
      )
      .all(readerKey, today) as { chapter_id: number }[];
    readIds = rows.map((r) => Number(r.chapter_id));
  }

  const used = readIds.length;

  return {
    is_pro: false,
    daily_limit: dailyLimit,
    used_today: used,
    remaining: Math.max(0, dailyLimit - used),
    read_chapter_ids_today: readIds,
    reset_in_seconds: getSecondsUntilTashkentMidnight(),
    date_tashkent: today,
  };
}

export async function checkAndRecordChapterRead(
  user: AuthUser | null,
  guestId: string,
  chapterId: number,
  dailyLimitOverride?: number
): Promise<{ allowed: boolean; quota: QuotaStatus; newlyConsumed: boolean }> {
  const status = await getQuotaStatus(user, guestId, dailyLimitOverride);

  if (status.is_pro) {
    return { allowed: true, quota: status, newlyConsumed: false };
  }

  if (status.read_chapter_ids_today.includes(chapterId)) {
    return { allowed: true, quota: status, newlyConsumed: false };
  }

  if (status.used_today >= status.daily_limit) {
    return { allowed: false, quota: status, newlyConsumed: false };
  }

  const readerKey = buildReaderKey(user, guestId);
  if (isSupabaseConfigured()) {
    const sb = getSupabase();
    await sb.from("daily_reads").upsert(
      {
        reader_key: readerKey,
        chapter_id: chapterId,
        read_date: status.date_tashkent,
      },
      { onConflict: "reader_key,chapter_id,read_date", ignoreDuplicates: true }
    );
  } else {
    const db = getDb();
    db.prepare(
      "INSERT OR IGNORE INTO daily_reads (reader_key, chapter_id, read_date) VALUES (?, ?, ?)"
    ).run(readerKey, chapterId, status.date_tashkent);
  }

  const nextReadIds = [...status.read_chapter_ids_today, chapterId];
  const nextUsed = nextReadIds.length;
  const updated: QuotaStatus = {
    ...status,
    used_today: nextUsed,
    remaining: Math.max(0, status.daily_limit - nextUsed),
    read_chapter_ids_today: nextReadIds,
  };
  return { allowed: true, quota: updated, newlyConsumed: true };
}
