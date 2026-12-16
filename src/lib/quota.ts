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
  guestId: string
): Promise<QuotaStatus> {
  const dailyLimit = await getDailyFreeLimit();
  const today = getTashkentDateString();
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

export async function checkAndRecordChapterRead(
  user: AuthUser | null,
  guestId: string,
  chapterId: number
): Promise<{ allowed: boolean; quota: QuotaStatus; newlyConsumed: boolean }> {
  const status = await getQuotaStatus(user, guestId);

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

  const updated = await getQuotaStatus(user, guestId);
  return { allowed: true, quota: updated, newlyConsumed: true };
}
