import { NextResponse } from "next/server";
import {
  getCurrentUser,
  getOrCreateGuestKey,
  getSettingsAsync,
  GUEST_COOKIE,
} from "@/lib/auth";
import { getQuotaStatus } from "@/lib/quota";

export async function GET() {
  const user = await getCurrentUser();
  const { guestId, isNew } = await getOrCreateGuestKey();
  const [quota, settings] = await Promise.all([
    getQuotaStatus(user, guestId),
    getSettingsAsync(),
  ]);

  const res = NextResponse.json({
    user,
    quota,
    settings: {
      site_name: settings.site_name || "MANGABOOK",
      pro_price: settings.pro_price || "20 000",
      daily_free_limit: Number(settings.daily_free_limit || "7"),
      rating_scale: Number(settings.rating_scale || "10"),
      telegram_username: settings.telegram_username || "",
    },
  });

  if (isNew) {
    res.cookies.set(GUEST_COOKIE, guestId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return res;
}
